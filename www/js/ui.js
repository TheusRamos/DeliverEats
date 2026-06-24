// Utilitários de tela e interface
function goTo(screen) {
  document.querySelectorAll('.screen').forEach(function (s) {
    s.classList.remove('active');
  });

  var target = document.getElementById('screen-' + screen);
  if (!target) {
    console.warn('Tela não encontrada:', screen);
    return;
  }

  target.classList.add('active');

  var nav = document.getElementById('bottom-nav');
  if (!nav) return;

  if (screen === 'login' || screen === 'register') {
    nav.style.display = 'none';
  } else {
    nav.style.display = 'flex';
    document.querySelectorAll('.nav-item').forEach(function (n) {
      n.classList.remove('active');
    });
    var t = document.getElementById('nav-' + screen);
    if (t) t.classList.add('active');
  }
}

function showToast(msg, type) {
  type = type || 'default';
  var t = document.getElementById('toast');
  var msgEl = document.getElementById('toast-msg');
  if (!t || !msgEl) return;

  msgEl.textContent = msg;
  t.className = 'toast show ' + type;
  setTimeout(function () {
    t.classList.remove('show');
  }, 2800);
}

function setLoading(btnId, loading) {
  var btn = document.getElementById(btnId);
  if (!btn) return;
  btn.disabled = loading;
  btn.textContent = loading ? 'Aguarde...' : btn.dataset.label;
}

function closeModal(id) {
  var modal = document.getElementById(id);
  if (modal) modal.classList.remove('open');
}

function showLocationModal() {
  var modal = document.getElementById('modal-location');
  if (modal) modal.classList.add('open');
}

function detectLocation() {
  closeModal('modal-location');

  if (!navigator.geolocation) {
    showToast('⚠️ Geolocalização não suportada', 'error');
    return;
  }

  navigator.geolocation.getCurrentPosition(
    function () {
      var loc = document.getElementById('loc-text');
      if (loc) loc.textContent = 'Localizado ✓';
      showToast('📍 Localização detectada!');
    },
    function () {
      showToast('⚠️ Não foi possível obter localização', 'error');
    },
    { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
  );
}

function formatarTelefone(input) {
  var v = input.value.replace(/\D/g, '').slice(0, 11);
  if (v.length <= 2) input.value = v.length ? '(' + v : '';
  else if (v.length <= 6) input.value = '(' + v.slice(0, 2) + ') ' + v.slice(2);
  else if (v.length <= 10) input.value = '(' + v.slice(0, 2) + ') ' + v.slice(2, 6) + '-' + v.slice(6);
  else input.value = '(' + v.slice(0, 2) + ') ' + v.slice(2, 7) + '-' + v.slice(7);
}

function friendlyAuthError(code) {
  var map = {
    'auth/user-not-found': 'Usuário não encontrado.',
    'auth/wrong-password': 'Senha incorreta.',
    'auth/invalid-email': 'E-mail inválido.',
    'auth/email-already-in-use': 'E-mail já cadastrado.',
    'auth/weak-password': 'Senha muito fraca (mín. 6 caracteres).',
    'auth/too-many-requests': 'Muitas tentativas. Aguarde um momento.',
    'auth/invalid-credential': 'E-mail ou senha inválidos.'
  };
  return map[code] || 'Erro inesperado. Tente novamente.';
}

window.goTo = goTo;
window.showToast = showToast;
window.closeModal = closeModal;
window.showLocationModal = showLocationModal;
window.detectLocation = detectLocation;
window.formatarTelefone = formatarTelefone;
