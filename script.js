const pageLoader = document.getElementById('pageLoader');
const navToggle = document.getElementById('navToggle');
const mobileMenu = document.getElementById('mobileMenu');
const filterButtons = document.querySelectorAll('.filter-button');
const menuGrid = document.getElementById('menuGrid');
const reservationForm = document.getElementById('reservationForm');
const cartBtn = document.getElementById('cartBtn');
const authBtn = document.getElementById('authBtn');

// Page loader
window.addEventListener('DOMContentLoaded', () => {
  setTimeout(() => {
    pageLoader?.classList.add('hidden');
    document.body.classList.add('loaded');
  }, 600);
});

// Mobile menu toggle
navToggle?.addEventListener('click', () => {
  const isOpen = mobileMenu.classList.toggle('open');
  mobileMenu.setAttribute('aria-hidden', String(!isOpen));
  navToggle.classList.toggle('open');
});

// Close mobile menu on link click
mobileMenu?.addEventListener('click', (event) => {
  if (event.target.tagName === 'A') {
    mobileMenu.classList.remove('open');
    mobileMenu.setAttribute('aria-hidden', 'true');
    navToggle.classList.remove('open');
  }
});

// Menu tab switching
// Menu filter buttons
filterButtons.forEach(button => {
  button.addEventListener('click', () => {
    filterButtons.forEach(b => b.classList.remove('active'));
    button.classList.add('active');
    const filter = button.getAttribute('data-filter');
    const cards = menuGrid.querySelectorAll('.menu-card');
    cards.forEach(card => {
      const cat = card.getAttribute('data-category');
      if (filter === 'all' || cat === filter) {
        card.style.display = '';
      } else {
        card.style.display = 'none';
      }
    });
  });
});

// Quantity Selector Controls
document.addEventListener('click', (e) => {
  if (e.target.classList.contains('qty-plus')) {
    const input = e.target.parentElement.querySelector('.qty-input');
    input.value = parseInt(input.value) + 1;
  }
  
  if (e.target.classList.contains('qty-minus')) {
    const input = e.target.parentElement.querySelector('.qty-input');
    if (parseInt(input.value) > 1) {
      input.value = parseInt(input.value) - 1;
    }
  }
});

// Add to Cart functionality
document.addEventListener('click', (e) => {
  if (e.target.classList.contains('add-to-cart-btn')) {
    const card = e.target.closest('.menu-card');
    const quantity = parseInt(card.querySelector('.qty-input').value);
    const productId = e.target.getAttribute('data-product-id');
    const productName = e.target.getAttribute('data-product-name');
    const productPrice = parseFloat(e.target.getAttribute('data-product-price'));

    const product = {
      id: productId,
      name: productName,
      price: productPrice,
      quantity: quantity
    };

    cartManager.addToCart(product);
    
    // Reset quantity for next selection
    card.querySelector('.qty-input').value = 1;
  }
});

// Cart Button - Show Cart Modal
cartBtn?.addEventListener('click', () => {
  showCartModal();
});

// Auth Button - Show Auth Modal or User Menu
authBtn?.addEventListener('click', () => {
  if (authManager.isAuthenticated()) {
    authManager.showUserMenu();
  } else {
    authManager.openModal();
  }
});

// Show Cart Modal
function showCartModal() {
  const cart = cartManager.getCart();
  const modal = document.createElement('div');
  modal.className = 'cart-modal';
  
  const cartHTML = cart.length === 0 
    ? '<p class="empty-cart">Your cart is empty</p>'
    : `
      <div class="cart-items">
        ${cart.map(item => `
          <div class="cart-item">
            <div class="item-info">
              <h4>${item.name}</h4>
              <p>KES ${item.price.toFixed(2)} × ${item.quantity}</p>
            </div>
            <div class="item-subtotal">
              <p>KES ${(item.price * item.quantity).toFixed(2)}</p>
            </div>
            <div class="item-actions">
              <input type="number" value="${item.quantity}" min="1" class="qty-update" data-product-id="${item.id}" />
              <button class="remove-btn" data-product-id="${item.id}">Remove</button>
            </div>
          </div>
        `).join('')}
      </div>
      <div class="cart-summary">
        <div class="summary-row">
          <span>Subtotal:</span>
          <span>KES ${cartManager.getCartTotal().toFixed(2)}</span>
        </div>
        <div class="summary-row">
          <span>Delivery Fee:</span>
          <span>KES 200</span>
        </div>
        <div class="summary-row total">
          <span>Total:</span>
          <span>KES ${(cartManager.getCartTotal() + 200).toFixed(2)}</span>
        </div>
        <button id="checkoutBtn" class="button button-primary">Proceed to Checkout</button>
      </div>
    `;

  modal.innerHTML = `
    <div class="cart-modal-content">
      <div class="cart-header">
        <h3>Your Cart</h3>
        <button class="modal-close" aria-label="Close">&times;</button>
      </div>
      ${cartHTML}
    </div>
  `;

  document.body.appendChild(modal);

  // Attach event listeners
  const closeBtn = modal.querySelector('.modal-close');
  closeBtn.addEventListener('click', () => modal.remove());

  const removeButtons = modal.querySelectorAll('.remove-btn');
  removeButtons.forEach(btn => {
    btn.addEventListener('click', (e) => {
      const productId = e.target.getAttribute('data-product-id');
      cartManager.removeFromCart(productId);
      modal.remove();
      showCartModal(); // Refresh cart modal
    });
  });

  const qtyUpdates = modal.querySelectorAll('.qty-update');
  qtyUpdates.forEach(input => {
    input.addEventListener('change', (e) => {
      const productId = e.target.getAttribute('data-product-id');
      const quantity = parseInt(e.target.value);
      cartManager.updateQuantity(productId, quantity);
      modal.remove();
      showCartModal(); // Refresh cart modal
    });
  });

  const checkoutBtn = modal.querySelector('#checkoutBtn');
  if (checkoutBtn) {
    checkoutBtn.addEventListener('click', () => {
      showCheckoutModal();
      modal.remove();
    });
  }

  modal.addEventListener('click', (e) => {
    if (e.target === modal) modal.remove();
  });
}

// Show Checkout Modal
function showCheckoutModal() {
  if (!authManager.isAuthenticated()) {
    alert('Please sign in to checkout');
    authManager.openModal();
    return;
  }

  const user = authManager.getCurrentUser();
  const cartTotal = cartManager.getCartTotal();
  const deliveryFee = 200;
  const total = cartTotal + deliveryFee;

  const modal = document.createElement('div');
  modal.className = 'checkout-modal';
  modal.innerHTML = `
    <div class="checkout-content">
      <h3>Checkout</h3>
      <button class="modal-close" aria-label="Close">&times;</button>
      
      <form id="checkoutForm" class="checkout-form">
        <div class="checkout-section">
          <h4>Delivery Address</h4>
          <input type="text" placeholder="Street address" required />
          <input type="text" placeholder="City/Area" required />
          <input type="text" placeholder="Postal code" required />
        </div>

        <div class="checkout-section">
          <h4>Payment Method</h4>
          <select id="paymentMethod" required>
            <option value="">Select payment method</option>
            <option value="mpesa">M-Pesa</option>
            <option value="card">Credit/Debit Card</option>
            <option value="cash">Cash on Delivery</option>
          </select>
        </div>

        <div class="checkout-summary">
          <div class="summary-row">
            <span>Subtotal:</span>
            <span>KES ${cartTotal.toFixed(2)}</span>
          </div>
          <div class="summary-row">
            <span>Delivery:</span>
            <span>KES ${deliveryFee}</span>
          </div>
          <div class="summary-row total">
            <span>Total:</span>
            <span>KES ${total.toFixed(2)}</span>
          </div>
        </div>

        <button type="submit" class="button button-primary">Complete Order</button>
      </form>
    </div>
  `;

  document.body.appendChild(modal);

  const closeBtn = modal.querySelector('.modal-close');
  closeBtn.addEventListener('click', () => modal.remove());

  const form = document.getElementById('checkoutForm');
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    
    const paymentMethod = document.getElementById('paymentMethod').value;
    const cart = cartManager.getCart();
    
    if (paymentMethod === 'mpesa') {
      // M-Pesa payment
      const phoneNumber = user.phone || prompt('Enter your M-Pesa phone number:');
      const orderId = `ORD-${Date.now()}`;
      
      modal.remove();
      mpesaManager.showPaymentModal(orderId, total, phoneNumber);

      // Create order after payment
      setTimeout(() => {
        const order = orderTrackingManager.createOrder(cart, user, 'mpesa');
        databaseManager.saveOrder(order);
        cartManager.clearCart();
        
        // Show order tracking
        orderTrackingManager.showTracking(order.id);
      }, 500);
    } else {
      // Other payment methods
      const orderId = `ORD-${Date.now()}`;
      const order = orderTrackingManager.createOrder(cart, user, paymentMethod);
      databaseManager.saveOrder(order);
      cartManager.clearCart();
      
      modal.remove();
      alert(`Order ${orderId} placed successfully! You will receive a confirmation shortly.`);
      orderTrackingManager.showTracking(order.id);
    }
  });
}

// Floating Order Button
const floatingOrder = document.getElementById('floatingOrder');
floatingOrder?.addEventListener('click', () => {
  document.querySelector('#menu').scrollIntoView({ behavior: 'smooth' });
});

// Live Chat Button
const liveChat = document.getElementById('liveChat');
liveChat?.addEventListener('click', () => {
  alert('Live chat coming soon! WhatsApp us at +254 712 345 678');
});

// Reservation form submission
reservationForm?.addEventListener('submit', (e) => {
  e.preventDefault();
  const formData = new FormData(reservationForm);
  const name = formData.get('name');
  const phone = formData.get('phone');
  const date = formData.get('date');
  const time = formData.get('time');
  const party = formData.get('party_size');

  // Toast confirmation
  const toast = document.createElement('div');
  toast.className = 'reserve-toast';
  toast.innerHTML = `<strong>Reservation Confirmed</strong><div>Thanks, ${name}. ${party} guest(s) • ${date} ${time}</div>`;
  document.body.appendChild(toast);
  reservationForm.reset();
  setTimeout(() => toast.remove(), 4200);
});

// Smooth scrolling for navigation links
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
  anchor.addEventListener('click', function (e) {
    const href = this.getAttribute('href');
    if (href !== '#' && document.querySelector(href)) {
      e.preventDefault();
      document.querySelector(href).scrollIntoView({
        behavior: 'smooth'
      });
    }
  });
});

// Order buttons (WhatsApp integration)
document.querySelectorAll('.order-btn').forEach(button => {
  button.addEventListener('click', () => {
    window.open(
      'https://wa.me/254712345678?text=Hello%20Bite%20Nation,%20I%20want%20to%20order.',
      '_blank'
    );
  });
});



