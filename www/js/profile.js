// Perfil do usuário
function getInitialsFromName(nameOrEmail) {
  var base = (nameOrEmail || 'Usuário').replace(/@.*/, '').replace(/[._-]+/g, ' ').trim();
  var parts = base.split(/\s+/).filter(Boolean);

  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }

  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

async function carregarTotalPedidosPerfil() {
  var counter = document.getElementById('profile-orders-count');
  if (!counter || !currentUser) return;

  counter.textContent = '...';

  try {
    if (isOnline && db) {
      var snap = await db.collection('pedidos')
        .where('userId', '==', currentUser.uid)
        .get();
      counter.textContent = String(snap.size);
      return;
    }

    if (typeof buscarPedidosLocaisUsuario === 'function') {
      var locais = await buscarPedidosLocaisUsuario(currentUser.uid);
      counter.textContent = String(locais.length);
      return;
    }
  } catch (e) {
    console.warn('Não foi possível carregar total de pedidos:', e);
  }

  counter.textContent = '—';
}

function loadProfile() {
  if (!currentUser) return;

  var nome = currentUser.displayName || currentUser.email.split('@')[0];
  var email = currentUser.email;
  var uid = currentUser.uid;
  var since = currentUser.metadata && currentUser.metadata.creationTime
    ? new Date(currentUser.metadata.creationTime).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })
    : '—';

  document.getElementById('profile-name-text').textContent = nome;
  document.getElementById('profile-email-text').textContent = email;
  document.getElementById('profile-since-text').textContent = 'Membro desde ' + since;
  document.getElementById('profile-email-detail').textContent = email;
  document.getElementById('profile-uid-text').textContent = uid;

  var avatar = document.getElementById('profile-avatar-text');
  if (avatar) avatar.textContent = getInitialsFromName(nome || email);

  carregarTotalPedidosPerfil();
}

window.loadProfile = loadProfile;
