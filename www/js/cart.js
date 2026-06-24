// Carrinho
function addToCart(name, price) {
  cartItems.push({ name: name, price: price });
  cartTotal += price;
  updateCartBar();
  showToast('✓ ' + name + ' adicionado!');
}

function updateCartBar() {
  var bar = document.getElementById('cart-bar');
  var count = document.getElementById('cart-count');
  var total = document.getElementById('cart-total');

  if (!bar || !count || !total) return;

  count.textContent = cartItems.length;
  total.textContent = 'R$ ' + cartTotal.toFixed(2).replace('.', ',');
  bar.style.display = cartItems.length > 0 ? 'flex' : 'none';
}

function confirmOrder() {
  if (!currentUser) {
    showToast('⚠️ Faça login para pedir', 'error');
    goTo('login');
    return;
  }

  if (cartItems.length === 0) {
    showToast('⚠️ Seu carrinho está vazio!', 'error');
    return;
  }

  var container = document.getElementById('modal-order-content');
  if (!container) return;

  var html = cartItems.map(function (item, i) {
    return `
      <div class="modal-cart-row">
        <div class="modal-cart-name">${item.name}</div>
        <div class="modal-cart-side">
          <div class="modal-cart-price">R$ ${item.price.toFixed(2).replace('.', ',')}</div>
          <button class="modal-cart-remove" onclick="removerDoCarrinho(${i})" aria-label="Remover item">✕</button>
        </div>
      </div>
    `;
  }).join('');

  html += `
    <div class="modal-cart-total">
      <div>Total:</div>
      <div class="modal-cart-total-value">R$ ${cartTotal.toFixed(2).replace('.', ',')}</div>
    </div>
  `;

  container.innerHTML = html;
  document.getElementById('modal-order').classList.add('open');
}

function removerDoCarrinho(index) {
  if (!cartItems[index]) return;

  cartTotal -= cartItems[index].price;
  cartItems.splice(index, 1);
  updateCartBar();

  if (cartItems.length === 0) {
    closeModal('modal-order');
    showToast('🗑️ Carrinho esvaziado');
  } else {
    confirmOrder();
  }
}

window.addToCart = addToCart;
window.updateCartBar = updateCartBar;
window.confirmOrder = confirmOrder;
window.removerDoCarrinho = removerDoCarrinho;
