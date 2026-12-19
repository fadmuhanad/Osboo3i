import { firebaseConfig } from './firebase-config.js';
const B = 'https://www.gstatic.com/firebasejs/10.14.1/';
const enabled = !!firebaseConfig.apiKey && !firebaseConfig.apiKey.startsWith('PASTE');
export const syncOn = enabled;
let push = () => {}, timer;

// يُستدعى مع كل حفظ محلي؛ يؤخّر الكتابة للسحابة قليلاً لتجميع التعديلات
export function pushData(get) { clearTimeout(timer); timer = setTimeout(() => push(get()), 800); }

const merge = (r, l) => ({
  ...r,
  days: { ...(l.days || {}), ...(r.days || {}) },
  goals: { ...(l.goals || {}), ...(r.goals || {}) },
  up: [...(r.up || []), ...(l.up || []).filter(a => !(r.up || []).some(b => b.t === a.t && b.d === a.d))],
  ts: Date.now()
});

export async function initSync({ getData, setData, onState }) {
  if (!enabled) return onState({ mode: 'local' });
  try {
    const [A, Au, F] = await Promise.all([import(B + 'firebase-app.js'), import(B + 'firebase-auth.js'), import(B + 'firebase-firestore.js')]);
    const app = A.initializeApp(firebaseConfig), auth = Au.getAuth(app), db = F.getFirestore(app);
    const login = async () => {
      const p = new Au.GoogleAuthProvider();
      try { await Au.signInWithPopup(auth, p); }
      catch (e) {
        if (e.code === 'auth/popup-blocked' || e.code === 'auth/operation-not-supported-in-this-environment') await Au.signInWithRedirect(auth, p);
        else if (e.code !== 'auth/popup-closed-by-user') onState({ mode: 'err', msg: 'تعذّر تسجيل الدخول: ' + e.code });
      }
    };
    const logout = () => Au.signOut(auth);
    Au.getRedirectResult(auth).catch(() => {});
    let unsub = null;
    Au.onAuthStateChanged(auth, u => {
      if (unsub) { unsub(); unsub = null; }
      push = () => {};
      if (!u) return onState({ mode: 'out', login });
      const ref = F.doc(db, 'users', u.uid);
      const write = d => F.setDoc(ref, { json: JSON.stringify(d), ts: d.ts || 0 })
        .catch(() => onState({ mode: 'err', msg: 'تعذّر الحفظ في السحابة، بياناتك محفوظة على الجهاز' }));
      push = write;
      onState({ mode: 'in', name: u.displayName || u.email, logout });
      unsub = F.onSnapshot(ref, s => {
        if (s.metadata.hasPendingWrites) return;
        const mine = getData(), r = s.data();
        if (!r) { write(mine); return; }
        const remote = JSON.parse(r.json);
        let first = false;
        try { first = localStorage.getItem('usbooei_linked') !== u.uid; localStorage.setItem('usbooei_linked', u.uid); } catch (e) {}
        if (first && Object.keys(mine.days || {}).length) { const m = merge(remote, mine); setData(m); write(m); }
        else if (r.ts > (mine.ts || 0)) setData(remote);
        else if (r.ts < (mine.ts || 0)) write(mine);
      });
    });
  } catch (e) { onState({ mode: 'err', msg: 'تعذّر تحميل خدمات Firebase، الحفظ على جهازك فقط' }); }
}
