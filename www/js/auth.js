// Login, cadastro e logout
function registrarObservadorAuth() {
  if (!auth) return;

  auth.onAuthStateChanged(function (user) {
    if (user) {
      currentUser = user;
      var greeting = document.getElementById('greeting-name');
      if (greeting) {
        greeting.textContent = 'Olá, ' + (user.displayName || user.email.split('@')[0]) + '! 👋';
      }
      sincronizarPendentes();
      goTo('menu');
    } else {
      currentUser = null;
      goTo('login');
    }
  });
}

async function doLogin() {
  var email = document.getElementById('login-email').value.trim();
  var pass = document.getElementById('login-pass').value;

  if (!email || !pass) {
    showToast('⚠️ Preencha e-mail e senha', 'error');
    return;
  }

  setLoading('btn-login', true);
  try {
    await auth.signInWithEmailAndPassword(email, pass);
    showToast('✅ Login realizado!');
  } catch (e) {
    showToast('❌ ' + friendlyAuthError(e.code), 'error');
  } finally {
    setLoading('btn-login', false);
  }
}

async function doRegister() {
  var email = document.getElementById('reg-email').value.trim();
  var pass = document.getElementById('reg-pass').value;
  var pass2 = document.getElementById('reg-pass2').value;

  if (!email) {
    showToast('⚠️ Informe um e-mail', 'error');
    return;
  }

  if (pass !== pass2) {
    showToast('⚠️ As senhas não coincidem', 'error');
    return;
  }

  if (pass.length < 6) {
    showToast('⚠️ Senha precisa ter mínimo 6 caracteres', 'error');
    return;
  }

  setLoading('btn-register', true);
  try {
    await auth.createUserWithEmailAndPassword(email, pass);
    showToast('🎉 Conta criada com sucesso!');
  } catch (e) {
    showToast('❌ ' + friendlyAuthError(e.code), 'error');
  } finally {
    setLoading('btn-register', false);
  }
}

async function doLogout() {
  if (activeOrderUnsub) activeOrderUnsub();
  cartItems = [];
  cartTotal = 0;
  updateCartBar();
  await auth.signOut();
  showToast('👋 Saiu da conta');
}

window.doLogin = doLogin;
window.doRegister = doRegister;
window.doLogout = doLogout;
