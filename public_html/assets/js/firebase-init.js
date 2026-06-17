// Firebase initialization — Google Sign-In + Cloud Functions + Analytics.
// Loaded as <script type="module" defer> from every page.
//
// What it does:
//   1. Initialises Firebase app + Analytics (best-effort).
//   2. Exposes a ready-state Promise + sign-in helpers via window.LAARISH_FB_INIT.
//   3. Every customer must sign in with Google before checkout. The Google
//      provider returns a verified email which we use for order updates.
//
// The Razorpay Key SECRET is NEVER here — it lives only in Firebase Secret
// Manager and is read at runtime by the Cloud Function.

import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-app.js";
import { getAnalytics, isSupported } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-analytics.js";
import {
  getAuth, GoogleAuthProvider, signInWithPopup, signOut, onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js";
import {
  getFunctions, httpsCallable
} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-functions.js";

const firebaseConfig = {
  apiKey: "AIzaSyAaqVYAk961fUCzZTAlBq0zzNUZwis5eio",
  authDomain: "alert-vim-497921-h2.firebaseapp.com",
  projectId: "alert-vim-497921-h2",
  storageBucket: "alert-vim-497921-h2.firebasestorage.app",
  messagingSenderId: "399266379308",
  appId: "1:399266379308:web:2626fbfadf4a0648118389",
  measurementId: "G-KDJDWSEEDS"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const functions = getFunctions(app, "asia-south1");

const googleProvider = new GoogleAuthProvider();
// `prompt=select_account` always shows the account picker even if the user
// is already signed in to a single Google account in this browser. Lets the
// customer pick which account to associate with the order.
googleProvider.setCustomParameters({ prompt: "select_account" });

// Async helper: kicks the popup, returns the signed-in user
function signInWithGoogle() {
  return signInWithPopup(auth, googleProvider).then((cred) => cred.user);
}

// Subscribers can call onAuth(cb) to react when auth state changes
function onAuth(cb) {
  return onAuthStateChanged(auth, cb);
}

// Resolve once the very first auth state event arrives (signed in OR not).
// shop.js awaits this so the Buy-Now path knows the initial state.
const authReady = new Promise((resolve) => {
  const unsub = onAuthStateChanged(auth, (user) => {
    unsub();
    resolve(user);
  });
});

// Expose helpers for shop.js
window.LAARISH_FB_INIT = authReady.then((initialUser) => ({
  app,
  auth,
  initialUser,                                   // user at first load, may be null
  getCurrentUser: () => auth.currentUser,
  signInWithGoogle,
  signOut: () => signOut(auth),
  onAuth,
  createOrder:   httpsCallable(functions, "createOrder"),
  verifyPayment: httpsCallable(functions, "verifyPayment")
}));

// Analytics — best-effort, never throws in unsupported environments.
isSupported().then((ok) => { if (ok) getAnalytics(app); }).catch(() => {});
