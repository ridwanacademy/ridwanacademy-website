// Ridwan Academy platform — Firebase connection (live).
// These values are public by design; the Firestore security rules protect the data.
window.RIDWAN_FIREBASE = {
  apiKey: "AIzaSyABwVSEZ4dhnWaewFGKt-BccT1KmhfCaR4",
  authDomain: "ridwan-academy.firebaseapp.com",
  projectId: "ridwan-academy",
  storageBucket: "ridwan-academy.firebasestorage.app",
  messagingSenderId: "853179680908",
  appId: "1:853179680908:web:90a707b377d8c71783d3a9"
};

// The private design test (newlook.*) uses invented sample data only: no real accounts, no real records.
if (/^newlook\./i.test(location.hostname)) { window.RIDWAN_FIREBASE = null; document.write('<script src="look-demo.js"></scr' + 'ipt>'); }
