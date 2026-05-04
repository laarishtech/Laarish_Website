// Firebase initialization — Analytics only (web).
// Loaded as <script type="module" defer> from every page.
// Public web config: API keys here are safe to expose (Firebase enforces auth via Security Rules / project settings).

import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-app.js";
import { getAnalytics, isSupported } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-analytics.js";

const firebaseConfig = {
  apiKey: "AIzaSyD8yNOuDGtgSVedGXGC_g60GpvTwi1RAsU",
  authDomain: "laarishwebsite.firebaseapp.com",
  projectId: "laarishwebsite",
  storageBucket: "laarishwebsite.firebasestorage.app",
  messagingSenderId: "1055309209299",
  appId: "1:1055309209299:web:52f3fd43824c77feffbe26",
  measurementId: "G-F4G6ZFXMWZ"
};

const app = initializeApp(firebaseConfig);

// Analytics requires browser features that some environments (e.g., file://, some embedded webviews) lack.
// `isSupported()` guards against errors in those cases.
isSupported().then((ok) => {
  if (ok) getAnalytics(app);
}).catch(() => { /* silently ignore */ });
