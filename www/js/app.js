// Inicialização principal do aplicativo
function bootstrapApp() {
  iniciarFirebase();

  abrirBancoLocal()
    .then(function () {
      atualizarStatusRede();
      console.log('✅ Banco local aberto com sucesso:', localDBTipo);
    })
    .catch(function (e) {
      console.error('Erro ao abrir banco local:', e);
      showToast('❌ Erro ao abrir banco local. Verifique o plugin SQLite.', 'error');
    });

  window.addEventListener('online', atualizarStatusRede);
  window.addEventListener('offline', atualizarStatusRede);

  registrarObservadorAuth();

  document.querySelectorAll('.cat').forEach(function (c) {
    c.addEventListener('click', function () {
      document.querySelectorAll('.cat').forEach(function (x) {
        x.classList.remove('active');
      });
      c.classList.add('active');
    });
  });

  var bottomNav = document.getElementById('bottom-nav');
  if (bottomNav) bottomNav.style.display = 'none';
}

// No Cordova, espere o deviceready. No navegador, use DOMContentLoaded.
if (window.cordova) {
  document.addEventListener('deviceready', bootstrapApp, false);
} else {
  document.addEventListener('DOMContentLoaded', bootstrapApp);
}
