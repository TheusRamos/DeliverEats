// Pedidos, Firebase, WhatsApp, histórico e acompanhamento
function atualizarStatusRede() {
  isOnline = navigator.onLine;

  var badge = document.getElementById('network-badge');
  if (badge) {
    badge.textContent = isOnline ? '🟢 Online' : '🔴 Offline';
    badge.className = 'network-badge ' + (isOnline ? 'online' : 'offline');
  }

  if (isOnline) sincronizarPendentes();
}

async function sincronizarPendentes() {
  if (!isOnline || !currentUser || !db) return;

  try {
    await garantirBancoLocal();
  } catch (e) {
    console.warn('Banco local indisponível para sincronizar:', e);
    return;
  }

  try {
    var pendentes = await buscarPedidosPendentes();

    for (var i = 0; i < pendentes.length; i++) {
      var pedido = pendentes[i];
      var dadosFirebase = Object.assign({}, pedido);
      delete dadosFirebase.localId;
      delete dadosFirebase.sincronizado;

      var docRef = await db.collection('pedidos').add(Object.assign({}, dadosFirebase, {
        createdAt: firebase.firestore.FieldValue.serverTimestamp()
      }));

      await marcarComoSincronizado(pedido.localId, docRef.id);
      showToast('☁️ Pedido #' + docRef.id.slice(-5).toUpperCase() + ' sincronizado!');
      listenOrder(docRef.id);
    }
  } catch (e) {
    console.error('Erro na sincronização:', e);
  }
}

async function placeOrder() {
  closeModal('modal-order');

  if (!currentUser) {
    showToast('⚠️ Faça login para pedir', 'error');
    return;
  }

  if (cartItems.length === 0) {
    showToast('⚠️ Seu carrinho está vazio!', 'error');
    return;
  }

  var pedido = {
    userId: currentUser.uid,
    userEmail: currentUser.email,
    items: cartItems.slice(),
    total: parseFloat(cartTotal.toFixed(2)),
    status: 'recebido',
    criadoEm: new Date().toISOString()
  };

  try {
    await garantirBancoLocal();
    var localId = await salvarPedidoLocal(pedido);

    abrirWhatsAppPedido(pedido);

    cartItems = [];
    cartTotal = 0;
    updateCartBar();
    goTo('track');

    if (isOnline && db) {
      showToast('☁️ Salvando pedido online...');

      var docRef = await db.collection('pedidos').add(Object.assign({}, pedido, {
        createdAt: firebase.firestore.FieldValue.serverTimestamp()
      }));

      await marcarComoSincronizado(localId, docRef.id);
      showToast('🚀 Pedido confirmado e enviado pro WhatsApp!');
      listenOrder(docRef.id);
    } else {
      showToast('📴 Sem internet — salvo localmente e aberto no WhatsApp!', 'offline');
      renderOrderTrackLocal(localId, pedido);
    }
  } catch (e) {
    console.error(e);
    showToast('❌ Erro ao salvar pedido', 'error');
  }
}

function abrirWhatsAppPedido(pedido) {
  var numeroRestaurante = '553488375356'; // Troque pelo número do restaurante.
  var listaWpp = pedido.items.map(function (item, i) {
    return '  ' + (i + 1) + '. ' + item.name + ' — R$ ' + item.price.toFixed(2).replace('.', ',');
  }).join('\n');

  var msgWpp = '🍔 *Novo Pedido Confirmado*\n\n' +
    '👤 Cliente: ' + pedido.userEmail + '\n\n' +
    '📋 *Itens:*\n' + listaWpp + '\n\n' +
    '💰 *Total: R$ ' + pedido.total.toFixed(2).replace('.', ',') + '*';

  var urlWpp = 'https://wa.me/' + numeroRestaurante + '?text=' + encodeURIComponent(msgWpp);

  // No Cordova, _system evita tentar abrir o link dentro do WebView do app.
  var target = window.cordova ? '_system' : '_blank';
  window.open(urlWpp, target);
}

function abrirWhatsAppAcompanhamento() {
  var numeroRestaurante = '553488375356'; // Mesmo número usado para receber pedidos.
  var cliente = currentUser && currentUser.email ? currentUser.email : 'cliente do app';
  var pedido = document.getElementById('order-id-text');
  var pedidoTexto = pedido && pedido.textContent ? pedido.textContent : 'meu pedido';
  var msg = 'Olá! Gostaria de acompanhar o status do ' + pedidoTexto + '. Cliente: ' + cliente + '.';
  var url = 'https://wa.me/' + numeroRestaurante + '?text=' + encodeURIComponent(msg);
  var target = window.cordova ? '_system' : '_blank';
  window.open(url, target);
}

function atualizarPainelEntrega(status, offline) {
  var estimate = document.getElementById('delivery-estimate-text');
  var note = document.getElementById('delivery-status-note');
  var icon = document.getElementById('delivery-icon');
  if (!estimate || !note || !icon) return;

  var data = {
    recebido: {
      icon: '⏱️',
      estimate: '35–50 min',
      note: 'Pedido recebido. A previsão é aproximada e pode ser confirmada pelo WhatsApp.'
    },
    preparando: {
      icon: '👨‍🍳',
      estimate: '25–40 min',
      note: 'A cozinha já está preparando seu pedido. O restaurante pode ajustar a previsão pelo status.'
    },
    saiu: {
      icon: '🛵',
      estimate: '10–20 min',
      note: 'O pedido saiu para entrega. Sem mapa pago, o contato direto fica pelo WhatsApp.'
    },
    entregue: {
      icon: '✅',
      estimate: 'Entregue',
      note: 'Pedido finalizado. Obrigado por comprar com a gente!'
    },
    offline: {
      icon: '📴',
      estimate: 'Aguardando internet',
      note: 'O pedido foi salvo no aparelho e será sincronizado quando a conexão voltar.'
    }
  };

  var selected = offline ? data.offline : (data[status] || data.recebido);
  icon.textContent = selected.icon;
  estimate.textContent = selected.estimate;
  note.textContent = selected.note;
}

function renderOrderTrackLocal(localId, data) {
  document.getElementById('order-id-text').textContent = '#LOCAL-' + localId;
  document.getElementById('order-name-text').textContent = data.items.map(function (i) { return i.name; }).join(', ');
  document.getElementById('order-items-text').textContent = data.items.length + ' item(s) · Pendente sincronização';
  document.getElementById('order-price-text').textContent = 'R$ ' + data.total.toFixed(2).replace('.', ',');
  atualizarPainelEntrega(data.status || 'recebido', true);

  var steps = document.querySelectorAll('.step');
  steps.forEach(function (s, i) {
    s.classList.remove('done', 'active');
    if (i === 0) s.classList.add('active');
  });
}

function listenOrder(orderId) {
  if (activeOrderUnsub) activeOrderUnsub();

  activeOrderUnsub = db.collection('pedidos').doc(orderId).onSnapshot(function (snap) {
    if (!snap.exists) return;
    renderOrderTrack(orderId, snap.data());
  });
}

function renderOrderTrack(orderId, data) {
  var statusMap = { recebido: 0, preparando: 1, saiu: 2, entregue: 3 };
  var idx = statusMap[data.status] !== undefined ? statusMap[data.status] : 0;
  var names = data.items.map(function (i) { return i.name; }).join(', ');

  document.getElementById('order-id-text').textContent = '#PED-' + orderId.slice(-5).toUpperCase();
  document.getElementById('order-name-text').textContent = names;
  document.getElementById('order-items-text').textContent = data.items.length + ' item(s) · Sincronizado ☁️';
  document.getElementById('order-price-text').textContent = 'R$ ' + data.total.toFixed(2).replace('.', ',');
  atualizarPainelEntrega(data.status || 'recebido', false);

  var steps = document.querySelectorAll('.step');
  steps.forEach(function (s, i) {
    s.classList.remove('done', 'active');
    if (i < idx) s.classList.add('done');
    else if (i === idx) s.classList.add('active');
  });
}

async function loadMyOrders() {
  if (!currentUser) return;

  if (isOnline && db) {
    try {
      var snap = await db.collection('pedidos')
        .where('userId', '==', currentUser.uid)
        .orderBy('createdAt', 'desc')
        .get();

      if (!snap.empty) {
        listenOrder(snap.docs[0].id);
        return;
      }
    } catch (e) {
      console.warn('Firebase indisponível, usando local:', e);
    }
  }

  try {
    await garantirBancoLocal();
    var local = await buscarUltimoPedidoLocal(currentUser.uid);
    if (local) renderOrderTrackLocal(local.localId, local);
  } catch (e) {
    console.warn('Não foi possível buscar pedido local:', e);
  }
}

async function loadHistory() {
  if (!currentUser) return;

  var container = document.getElementById('history-items');
  if (!container) return;

  container.innerHTML = '<div class="no-order-msg">Carregando histórico...</div>';

  try {
    var orders = [];

    if (isOnline && db) {
      var snap = await db.collection('pedidos')
        .where('userId', '==', currentUser.uid)
        .orderBy('createdAt', 'desc')
        .get();

      orders = snap.docs.map(function (d) { return d.data(); });
    } else {
      await garantirBancoLocal();
      var local = await buscarUltimoPedidoLocal(currentUser.uid);
      if (local) orders = [local];
    }

    var recentProducts = [];
    orders.forEach(function (order) {
      (order.items || []).forEach(function (item) {
        if (recentProducts.length < 5) {
          recentProducts.push(Object.assign({}, item, { date: order.criadoEm }));
        }
      });
    });

    if (recentProducts.length === 0) {
      container.innerHTML = `
        <div class="no-order-msg">
          <span class="big">🕰️</span>
          Seu histórico está vazio.<br>Faça seu primeiro pedido!
        </div>`;
      return;
    }

    container.innerHTML = recentProducts.map(function (p) {
      return `
        <div class="item-card" style="margin-bottom: 12px; cursor: default;">
          <div class="item-emoji">🕒</div>
          <div class="item-info">
            <div class="item-name">${p.name}</div>
            <div class="item-desc">Pedido em: ${new Date(p.date).toLocaleDateString('pt-BR')}</div>
            <div class="item-price">R$ ${p.price.toFixed(2).replace('.', ',')}</div>
          </div>
        </div>
      `;
    }).join('');
  } catch (e) {
    console.error('Erro ao carregar histórico:', e);
    container.innerHTML = '<div class="no-order-msg">Erro ao carregar histórico.</div>';
  }
}

window.atualizarStatusRede = atualizarStatusRede;
window.sincronizarPendentes = sincronizarPendentes;
window.placeOrder = placeOrder;
window.loadMyOrders = loadMyOrders;
window.loadHistory = loadHistory;
window.abrirWhatsAppAcompanhamento = abrirWhatsAppAcompanhamento;
window.atualizarPainelEntrega = atualizarPainelEntrega;
