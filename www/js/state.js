// Estado global do aplicativo
// Usamos var para ficar disponível entre os arquivos JS clássicos do Cordova.
var firebaseApp = null;
var auth = null;
var db = null;

var currentUser = null;
var cartItems = [];
var cartTotal = 0;
var activeOrderUnsub = null;
var isOnline = navigator.onLine;
