import * as FB from './firebase.js';
const {initSync,pushData}=FB,syncOn=!!FB.syncOn;
let menu=null;

const K='usbooei_v1',PN=['فجر','ظهر','عصر','مغرب','عشاء'];
let S={days:{},goals:{},up:[]},off=0;
try{const r=localStorage.getItem(K);if(r)S=Object.assign(S,JSON.parse(r))}catch(e){}
const store=()=>{try{localStorage.setItem(K,JSON.stringify(S))}catch(e){}};
const save=()=>{S.ts=Date.now();store();pushData(()=>S);maybeBanner()};
const iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const L='ar-SA-u-nu-latn-ca-gregory';
const day=k=>S.days[k]||(S.days[k]={wake:'',tasks:[],appts:'',pr:[0,0,0,0,0]});
const CITIES=[{n:'جدة',lat:21.5433,lng:39.1728},{n:'مكة المكرمة',lat:21.3891,lng:39.8579},{n:'المدينة المنورة',lat:24.4686,lng:39.6142},{n:'الرياض',lat:24.7136,lng:46.6753},{n:'الدمام',lat:26.4207,lng:50.0888},{n:'الطائف',lat:21.2703,lng:40.4158},{n:'أبها',lat:18.2164,lng:42.5053},{n:'تبوك',lat:28.3838,lng:36.5662}];
S.loc=S.loc||CITIES[0];
const IQ=[25,20,20,10,20];
const R=Math.PI/180,sin=x=>Math.sin(x*R),cos=x=>Math.cos(x*R),tan=x=>Math.tan(x*R),asin=x=>Math.asin(x)/R,acos=x=>Math.acos(Math.max(-1,Math.min(1,x)))/R,atan2=(y,x)=>Math.atan2(y,x)/R,acot=x=>Math.atan(1/x)/R;
const fa=a=>((a%360)+360)%360,fh=h=>((h%24)+24)%24;
function jul(y,m,d){if(m<=2){y--;m+=12}const A=Math.floor(y/100),B=2-A+Math.floor(A/4);return Math.floor(365.25*(y+4716))+Math.floor(30.6001*(m+1))+d+B-1524.5}
function prayerTimes(date){
  const{lat,lng}=S.loc,tz=-date.getTimezoneOffset()/60,jd=jul(date.getFullYear(),date.getMonth()+1,date.getDate())-lng/360;
  const sp=t=>{const D=jd+t-2451545,g=fa(357.529+0.98560028*D),q=fa(280.459+0.98564736*D),L=fa(q+1.915*sin(g)+0.02*sin(2*g)),e=23.439-3.6e-7*D,RA=fh(atan2(cos(e)*sin(L),cos(L))/15);return{d:asin(sin(e)*sin(L)),eq:q/15-RA}};
  const noon=t=>fh(12-sp(t).eq);
  const sat=(a,t,ccw)=>{const d=sp(t).d,v=acos((-sin(a)-sin(d)*sin(lat))/(cos(d)*cos(lat)))/15;return noon(t)+(ccw?-v:v)};
  const asr=t=>{const d=sp(t).d;return sat(-acot(1+tan(Math.abs(lat-d))),t)};
  const adj=tz-lng/15,mg=sat(0.833,18/24)+adj;
  const T=[sat(18.5,5/24,1)+adj,noon(12/24)+adj,asr(13/24)+adj,mg,mg+1.5];
  const f12=h=>{const m=Math.round(fh(h)*60);let H=Math.floor(m/60)%24;const M=m%60,s=H<12?'ص':'م';H=H%12||12;return H+':'+String(M).padStart(2,'0')+' '+s};
  return T.map((h,i)=>[f12(h),f12(h+IQ[i]/60)]);
}
const HF=new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura-nu-latn',{day:'numeric',month:'numeric',year:'numeric'}),HM=new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura-nu-latn',{month:'long'});
function hijri(d){try{const p=HF.formatToParts(d),g=t=>+p.find(x=>x.type===t).value;return{d:g('day'),m:g('month'),y:g('year'),mn:HM.format(d)}}catch(e){return{d:'',m:0,y:'',mn:''}}}
function virtues(d,h){
  const v=[];
  if(d.getDay()===5)v.push('🕌 يوم الجمعة — سورة الكهف والصلاة على النبي');
  if(h.d>=13&&h.d<=15&&h.m!==9)v.push('🌕 من الأيام البيض — صيام');
  if(h.m===9)v.push('🌙 رمضان — اليوم '+h.d);
  if(h.m===1&&h.d===10)v.push('✨ يوم عاشوراء');
  if(h.m===10&&h.d===1)v.push('🎉 عيد الفطر');
  if(h.m===12){if(h.d===9)v.push('✨ يوم عرفة');else if(h.d===10)v.push('🎉 عيد الأضحى');else if(h.d<9)v.push('✨ العشر من ذي الحجة')}
  return v;
}
function weekDays(){const d=new Date();d.setHours(0,0,0,0);d.setDate(d.getDate()-d.getDay()+off*7);return[...Array(7)].map((_,i)=>{const x=new Date(d);x.setDate(d.getDate()+i);return x})}
function fmt(v){if(!v)return'--:--';let[h,m]=v.split(':').map(Number);const s=h<12?'صباحاً':'مساءً';h=h%12||12;return h+':'+String(m).padStart(2,'0')+' '+s}
function remDays(d){if(!d)return null;const t=new Date();t.setHours(0,0,0,0);return Math.round((new Date(d+'T00:00')-t)/864e5)}
function rem(d){const n=remDays(d);if(n===null)return'';
  const u=x=>x===1?'يوم':x===2?'يومين':x<=10?x+' أيام':x+' يوم';
  if(n===0)return'اليوم';if(n===1)return'بكرة';if(n===2)return'بعد يومين';
  return n>0?'باقي '+u(n):'فات منذ '+u(-n)}
function render(){
  const ds=weekDays(),todayK=iso(new Date()),wk=iso(ds[0]);
  const sat6=ds[6],doy=Math.round((sat6-new Date(sat6.getFullYear(),0,1))/864e5)+1;
  document.getElementById('ym').textContent=ds[3].toLocaleDateString(L,{month:'long',year:'numeric'});
  const hm=hijri(ds[3]);document.getElementById('wn').textContent='الأسبوع '+Math.ceil(doy/7)+' من السنة'+(hm.mn?' · '+hm.mn+' '+hm.y+' هـ':'');
  document.getElementById('range').textContent=ds[0].toLocaleDateString(L,{day:'numeric',month:'long'})+' – '+ds[6].toLocaleDateString(L,{day:'numeric',month:'long',year:'numeric'});
  let h='',tT=0,tD=0,pr=0,wakes=[],best=null;
  ds.forEach(d=>{
    const k=iso(d),o=day(k),t=o.tasks.length,dn=o.tasks.filter(x=>x.d).length;
    tT+=t;tD+=dn;pr+=o.pr.filter(Boolean).length;
    if(o.wake){const[a,b]=o.wake.split(':');wakes.push(+a*60+ +b)}
    if(t&&(!best||dn>best[1]))best=[d,dn];
    const cls=k===todayK?'today':(k<todayK?'past':'');const ap=S.up.filter(u=>u.d===k),pt=prayerTimes(d),hj=hijri(d),vs=virtues(d,hj);
    h+=`<section class="card day ${cls}" data-k="${k}">
      <h2>${d.toLocaleDateString(L,{weekday:'long'})}<span>${d.toLocaleDateString(L,{day:'numeric',month:'short'})}<small>${hj.d} ${hj.mn}</small></span></h2>${vs.length?`<div class="vs">${vs.map(x=>`<span>${x}</span>`).join('')}</div>`:''}
      <div class="bar"><i style="width:${t?dn/t*100:0}%"></i></div>
      <div><div class="lbl">متى استيقظت اليوم؟</div><div class="tw"><span class="tv">${fmt(o.wake)}</span><i class="ck">◷</i><input type="time" data-f="wake" value="${o.wake}"></div></div>
      <div><div class="lbl">المهام</div>
        ${o.tasks.map((x,i)=>`<div class="t ${x.d?'done':''}" data-i="${i}"><i class="h" draggable="true" data-h="${k}|${i}" title="اسحب لتحريك المهمة">⋮⋮</i><input type="checkbox" data-c="${i}" ${x.d?'checked':''}><span contenteditable="true" data-e="${i}">${esc(x.t)}</span><b data-o="${i}" title="خيارات">⋯</b></div>${menu&&menu.k===k&&menu.i===i?`<div class="tm" data-i="${i}"><button data-a="up">↑ فوق</button><button data-a="down">↓ تحت</button><button data-a="dup">⧉ نسخ</button><button data-a="tom">⇠ بكرة</button><button data-a="del">✕ حذف</button></div>`:''}`).join('')}
        <input type="text" id="in-${k}" data-add placeholder="+ أضف مهمة">
      </div>
      ${ap.length?`<div><div class="lbl">مواعيد</div>${ap.map(u=>`<div class="ap">📌 ${esc(u.t)}</div>`).join('')}</div>`:''}
      <div><div class="lbl">الصلوات <span style="font-weight:400">· أذان / إقامة</span></div><div class="pl">${PN.map((n,i)=>`<label class="${o.pr[i]?'on':''}"><input type="checkbox" data-p="${i}"><b>${i===1&&d.getDay()===5?'الجمعة':n}</b><span>${pt[i][0]}</span><span>${pt[i][1]}</span></label>`).join('')}</div></div>
    </section>`;
  });
  const pct=tT?Math.round(tD/tT*100):0;
  const avg=wakes.length?(m=>String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0'))(Math.round(wakes.reduce((a,b)=>a+b)/wakes.length)):'—';
  const ups=[...S.up].map((u,i)=>({...u,i})).sort((a,b)=>(a.d||'9').localeCompare(b.d||'9'));
  h+=`<section class="card sum">
    <h2 style="margin:0;font-size:20px;font-weight:800">ملخص الأسبوع</h2>
    <div class="stats"><div class="ring" style="--p:${pct}"><div>${pct}%</div></div>
    <ul><li>المهام: <b>${tD}/${tT}</b></li><li>الصلوات: <b>${pr}/35</b></li><li>متوسط الاستيقاظ: <b>${avg==='—'?avg:fmt(avg)}</b></li>${best?`<li>أفضل يوم: <b>${best[0].toLocaleDateString(L,{weekday:'long'})}</b></li>`:''}</ul></div>
    <div><div class="lbl">هدفي لهذا الأسبوع</div><textarea id="goal" placeholder="وش أهم شي تبغى تنجزه؟">${esc(S.goals[wk]||'')}</textarea></div>
    <div><div class="lbl">موعد المهام القادمة</div>
      ${ups.map(u=>`<div class="u"><span>${esc(u.t)}${u.d?`<small class="${remDays(u.d)<0?'late':''}">${rem(u.d)}</small>`:''}</span><span><em>${u.d?new Date(u.d+'T00:00').toLocaleDateString(L,{day:'numeric',month:'short'}):''}</em> <b data-ux="${u.i}" style="cursor:pointer;font-weight:400">✕</b></span></div>`).join('')}
      <div class="up" style="margin-top:8px"><input type="text" id="ut" placeholder="مهمة قادمة"><div class="dw"><input type="date" id="ud"><span class="ph">اختر موعد مهمتك القادمة من هنا</span></div><button id="ua">+ إضافة</button></div>
    </div></section>`;
  document.getElementById('app').innerHTML=h;
}
const app=document.getElementById('app');
app.addEventListener('change',e=>{
  const el=e.target,c=el.closest('.day');
  if(c){const o=day(c.dataset.k);
    if(el.dataset.f){o[el.dataset.f]=el.value;save();if(el.dataset.f==='wake'){const sp=el.parentNode.querySelector('.tv');if(sp)sp.textContent=fmt(el.value)}return}
    if(el.dataset.c!==undefined){o.tasks[+el.dataset.c].d=el.checked;save();render();return}
    if(el.dataset.p!==undefined){o.pr[+el.dataset.p]=el.checked?1:0;save();render();return}}
  if(el.id==='goal'){S.goals[iso(weekDays()[0])]=el.value;save()}
});
app.addEventListener('keydown',e=>{
  if(e.key==='Enter'&&e.target.dataset.add!==undefined&&e.target.value.trim()){
    const k=e.target.closest('.day').dataset.k;day(k).tasks.push({t:e.target.value.trim(),d:false});save();render();document.getElementById('in-'+k).focus()}
});
app.addEventListener('click',e=>{
  const el=e.target,c=el.closest('.day');
  if(c&&el.dataset.o!==undefined){const i=+el.dataset.o;menu=menu&&menu.k===c.dataset.k&&menu.i===i?null:{k:c.dataset.k,i};render();return}
  if(c&&el.dataset.a){const k=c.dataset.k,i=+el.closest('.tm').dataset.i,T=day(k).tasks,a=el.dataset.a;
    if(a==='del')T.splice(i,1);
    else if(a==='dup')T.splice(i+1,0,{t:T[i].t,d:false});
    else if(a==='up'&&i>0){[T[i-1],T[i]]=[T[i],T[i-1]];menu={k,i:i-1}}
    else if(a==='down'&&i<T.length-1){[T[i+1],T[i]]=[T[i],T[i+1]];menu={k,i:i+1}}
    else if(a==='tom'){const n=new Date(k+'T00:00');n.setDate(n.getDate()+1);day(iso(n)).tasks.push({t:T[i].t,d:false});T.splice(i,1)}
    if(a==='del'||a==='dup'||a==='tom')menu=null;
    save();render();return}
  if(el.dataset.ux!==undefined){S.up.splice(+el.dataset.ux,1);save();render()}
  if(el.id==='ua'){const t=document.getElementById('ut').value.trim();if(t){S.up.push({t,d:document.getElementById('ud').value});save();render()}}
});
app.addEventListener('focusout',e=>{const el=e.target;if(el.dataset.e===undefined)return;const c=el.closest('.day');if(!c)return;const T=day(c.dataset.k).tasks,i=+el.dataset.e,v=el.textContent.trim();if(!T[i])return;
  if(!v){T.splice(i,1);menu=null;save();render();return}
  if(v!==T[i].t){T[i].t=v;save()}});
app.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.dataset.e!==undefined){e.preventDefault();e.target.blur()}});
app.addEventListener('paste',e=>{if(e.target.dataset.e===undefined)return;e.preventDefault();document.execCommand('insertText',false,e.clipboardData.getData('text/plain').replace(/\n/g,' '))});
app.addEventListener('dragstart',e=>{const h=e.target.closest&&e.target.closest('[data-h]');if(!h)return;e.dataTransfer.setData('text/plain',h.dataset.h);e.dataTransfer.effectAllowed='move';e.dataTransfer.setDragImage(h.closest('.t'),10,10)});
app.addEventListener('dragover',e=>{if(e.target.closest&&e.target.closest('.day'))e.preventDefault()});
app.addEventListener('drop',e=>{const c=e.target.closest&&e.target.closest('.day');if(!c)return;e.preventDefault();
  const[sk,si]=e.dataTransfer.getData('text/plain').split('|');if(!sk)return;
  const row=e.target.closest('.t'),src=day(sk).tasks,dst=day(c.dataset.k).tasks,t=src.splice(+si,1)[0];if(!t)return;
  let at=row?+row.dataset.i:dst.length;if(sk===c.dataset.k&&row&&+si<at)at--;
  dst.splice(at,0,t);menu=null;save();render()});
app.addEventListener('focusin',e=>{if(e.target.id==='ud'){e.target.parentNode.classList.add('has');try{e.target.showPicker()}catch(x){}}});
app.addEventListener('focusout',e=>{if(e.target.id==='ud'&&!e.target.value)e.target.parentNode.classList.remove('has')});
app.addEventListener('click',e=>{if(e.target.dataset.f==='wake'){try{e.target.showPicker()}catch(x){}}});
app.addEventListener('focusout',e=>{if(e.target.dataset.f==='wake')render()});
document.getElementById('next').onclick=()=>{off++;render()};
document.getElementById('prev').onclick=()=>{off--;render()};
document.getElementById('now').onclick=()=>{off=0;render()};
const city=document.getElementById('city'),lm=document.getElementById('locmsg');
city.innerHTML=CITIES.map((c,i)=>`<option value="${i}">${c.n}</option>`).join('')+'<option value="g">موقعي الحالي</option>';
function syncCity(){const i=CITIES.findIndex(c=>c.n===S.loc.n);city.value=i<0?'g':i}
function gps(){
  if(!navigator.geolocation){lm.textContent='المتصفح ما يدعم تحديد الموقع، اختر مدينتك';syncCity();return}
  lm.textContent='جاري تحديد الموقع...';
  navigator.geolocation.getCurrentPosition(p=>{S.loc={n:'موقعي الحالي',lat:p.coords.latitude,lng:p.coords.longitude};save();lm.textContent='';syncCity();render()},()=>{lm.textContent='ما قدرت أحدد موقعك، اختر مدينتك من القائمة';syncCity()},{timeout:10000});
}
city.onchange=()=>{if(city.value==='g')return gps();S.loc=CITIES[+city.value];save();render()};
document.getElementById('gps').onclick=gps;
syncCity();
render();

const acct=document.getElementById('acct'),hint=document.getElementById('hint');
const LS=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){return null}};
let login=null;
const ov=document.createElement('div');ov.id='login';ov.hidden=true;
ov.innerHTML='<div class="lg"><img src="icon-192.png" alt="" width="72" height="72"><div class="lt">أُسبوعي</div><p>أسبوعك كامل قدامك، بدون تعقيد.</p><button id="lgo">المتابعة بحساب Google</button><a href="#" id="lgs">جرّب بدون حساب</a><small>مهامك تتزامن بين جوالك وكمبيوترك.<br>ما نطلب كلمة مرور.</small><em id="lge"></em></div>';
document.body.appendChild(ov);
const bn=document.createElement('div');bn.id='bn';bn.hidden=true;
bn.innerHTML='<span>اربط حسابك عشان ما تضيع مهامك وتوصل لها من أي جهاز</span><button id="bnl">ربط</button><b id="bnx" title="إغلاق">×</b>';
document.querySelector('header').before(bn);
const hasTasks=()=>Object.values(S.days).some(d=>d.tasks&&d.tasks.length);
function maybeBanner(){if(login&&LS('usbooei_guest')&&!LS('usbooei_bn')&&hasTasks())bn.hidden=false}
function showLogin(on,msg){ov.hidden=!on;document.getElementById('lge').textContent=msg||'';document.body.classList.toggle('lock',on)}
document.getElementById('lgo').onclick=async()=>{
  if(!login){showLogin(true,'جاري التحميل… جرّب بعد ثواني');return}
  showLogin(true,'جاري الدخول…');
  try{await login()}catch(e){}
  if(!ov.hidden)showLogin(true,'')};
document.getElementById('lgs').onclick=e=>{e.preventDefault();LS('usbooei_guest','1');showLogin(false);maybeBanner()};
document.getElementById('bnl').onclick=()=>{if(login)login()};
document.getElementById('bnx').onclick=()=>{LS('usbooei_bn','1');bn.hidden=true};
function ui(st){
  acct.innerHTML='';bn.hidden=true;
  const btn=(t,f)=>{const b=document.createElement('button');b.textContent=t;b.onclick=f;acct.appendChild(b)};
  if(st.mode==='local'){hint.textContent='يُحفظ على جهازك فقط (المزامنة غير مفعّلة)';showLogin(false);return}
  if(st.mode==='in'){login=null;showLogin(false);hint.textContent='☁️ متزامن مع حسابك: '+st.name;btn('خروج',st.logout);return}
  if(st.mode==='err'){hint.textContent=st.msg;if(!ov.hidden)showLogin(true,st.msg);return}
  login=st.login;
  hint.textContent='يُحفظ على جهازك — سجّل دخولك لتتزامن بياناتك بين أجهزتك';
  btn('تسجيل الدخول بجوجل',login);
  if(!LS('usbooei_guest'))showLogin(true);else maybeBanner();
}
if(syncOn&&!LS('usbooei_guest')&&!LS('usbooei_linked'))showLogin(true);
initSync({getData:()=>S,setData:d=>{S=Object.assign({days:{},goals:{},up:[]},d);S.loc=S.loc||CITIES[0];store();syncCity();render()},onState:ui});
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
