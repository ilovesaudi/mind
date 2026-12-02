/* Account + sync for the standalone site: a thin adapter that exposes the same `user` and `db` interface the app
   already uses (it was written against a Firestore-like API), backed by Firebase Auth (Google) and Firestore.
   Until src/firebase-config.json holds a real config, `enabled` is false and the app stays local-only. */
import { initializeApp } from 'firebase/app';
import { getAuth, onAuthStateChanged, GoogleAuthProvider, signInWithPopup, reauthenticateWithPopup, signInWithRedirect, signInWithCredential, getRedirectResult, signOut as fbSignOut, connectAuthEmulator } from 'firebase/auth';
import { initializeFirestore, persistentLocalCache, persistentMultipleTabManager, memoryLocalCache, collection, doc, getDoc, setDoc, deleteDoc, onSnapshot, connectFirestoreEmulator } from 'firebase/firestore';
import fileCfg from '../../src/firebase-config.json';

const cfg = window.__FB_CFG || fileCfg; // __FB_CFG is only set by automated tests (emulator)

const enabled = !!(cfg && cfg.apiKey && cfg.projectId);
const api = { enabled };
window.__fb = api;

if (enabled) {
  const app = initializeApp(cfg), auth = getAuth(app);
  if (cfg.useEmulator) connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
  let cur = null, ready; const first = new Promise(r => { ready = r; });
  onAuthStateChanged(auth, u => { cur = u; ready(); }, () => ready());
  getRedirectResult(auth).catch(() => {});
  api.signIn = async () => {
    const p = new GoogleAuthProvider(); p.setCustomParameters({ prompt: 'select_account' });
    try { await signInWithPopup(auth, p); return 'ok'; }
    catch (e) {
      if (e && (e.code === 'auth/popup-blocked' || e.code === 'auth/operation-not-supported-in-this-environment')) { await signInWithRedirect(auth, p); return 'redirect'; }
      if (e && (e.code === 'auth/popup-closed-by-user' || e.code === 'auth/cancelled-popup-request')) return 'cancelled';
      throw e;
    }
  };
  // Google Drive backup: the same Google account is asked once more for the narrow `drive.file` scope (only files this app creates)
  api.driveToken = async () => {
    if (!cur) return { error: 'signin' };
    const p = new GoogleAuthProvider(); p.addScope('https://www.googleapis.com/auth/drive.file'); p.setCustomParameters({ login_hint: cur.email || '' });
    try { const r = await reauthenticateWithPopup(cur, p), c = GoogleAuthProvider.credentialFromResult(r); return c && c.accessToken ? { token: c.accessToken } : { error: 'notoken' }; }
    catch (e) { const c = e && e.code; if (c === 'auth/popup-closed-by-user' || c === 'auth/cancelled-popup-request') return { error: 'cancelled' }; if (c === 'auth/popup-blocked') return { error: 'popup' }; return { error: c || 'fail' }; }
  };
  api.signOut = () => fbSignOut(auth);
  api.user = () => cur;
  if (cfg.useEmulator) api.testSignIn = (email, name) => signInWithCredential(auth, GoogleAuthProvider.credential(JSON.stringify({ sub: email, email, email_verified: true, display_name: name || email })));

  let db = null;
  const getDb = () => { if (db) return db; db = initializeFirestore(app, { localCache: cfg.useEmulator ? memoryLocalCache() : persistentLocalCache({ tabManager: persistentMultipleTabManager() }) }); if (cfg.useEmulator) connectFirestoreEmulator(db, '127.0.0.1', 8080); return db; };
  const withTimeout = (p, ms) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(Object.assign(new Error('timeout'), { code: 'unavailable' })), ms))]);

  const userCap = {
    id: async () => { await first; return cur ? cur.uid : null; },
    me: async () => { await first; return cur ? { name: cur.displayName || cur.email || '', avatarUrl: cur.photoURL || '' } : null; }
  };
  const dbCap = {
    collection(path) { // the app asks for data/users/<uid>; documents live at users/<uid>/maps/<id> (so security rules can match the uid)
      const m = /^data\/users\/([^/]+)$/.exec(path); if (!m) throw new Error('unsupported path');
      const col = collection(getDb(), 'users', m[1], 'maps');
      return {
        onSnapshot(cb, err) {
          return onSnapshot(col, { includeMetadataChanges: true },
            s => cb({ metadata: { fromCache: s.metadata.fromCache }, docs: s.docs.map(d => ({ id: d.id, exists: true, data: () => d.data() })) }),
            e => err && err({ code: e && e.code }));
        },
        doc(id) { const r = doc(col, id); return { set: d => withTimeout(setDoc(r, d), 20000), delete: () => withTimeout(deleteDoc(r), 20000) }; }
      };
    }
  };
  // sharing a map by link: a public document `shares/<random id>` that anyone holding the id can read (never list); only its owner writes it
  api.shareGet = async id => { const s = await withTimeout(getDoc(doc(getDb(), 'shares', String(id))), 15000); return s.exists() ? s.data() : null; };
  api.shareSet = (id, d) => withTimeout(setDoc(doc(getDb(), 'shares', String(id)), d), 20000);
  api.shareDelete = id => withTimeout(deleteDoc(doc(getDb(), 'shares', String(id))), 20000);

  const base = window.claude && window.claude.use ? window.claude.use.bind(window.claude) : async () => null;
  window.claude = window.claude || {};
  window.claude.use = async n => n === 'user' ? userCap : n === 'db' ? dbCap : base(n);
}
