// Configuração do Firebase
// Observação: a segurança real do Firebase deve ser feita nas Rules do Firestore.
var firebaseConfig = {
  apiKey: "AIzaSyDSEt8o7oHjmvtqGY-tFKaCtDlw-Xx5niI",
  authDomain: "delivery-app-a10e7.firebaseapp.com",
  projectId: "delivery-app-a10e7",
  storageBucket: "delivery-app-a10e7.firebasestorage.app",
  messagingSenderId: "279796690578",
  appId: "1:279796690578:web:35d425754ebc8398e9004b",
  measurementId: "G-QJNW4GNZZQ"
};

function iniciarFirebase() {
  if (typeof firebase === 'undefined') {
    showToast('❌ Firebase não carregou. Verifique a internet/CSP.', 'error');
    console.error('Firebase SDK não foi carregado.');
    return;
  }

  if (!firebase.apps.length) {
    firebaseApp = firebase.initializeApp(firebaseConfig);
  } else {
    firebaseApp = firebase.app();
  }

  auth = firebase.auth();
  db = firebase.firestore();
}
