// Shopping Cart Manager
class CartManager {
  constructor() {
    this.cart = JSON.parse(localStorage.getItem('bitenation_cart')) || [];
    this.cartCount = document.getElementById('cartCount');
    this.cartTotal = document.getElementById('cartTotal');
    this.updateCartUI();
  }

  addToCart(product) {
    const existingItem = this.cart.find(item => item.id === product.id);
    
    if (existingItem) {
      existingItem.quantity += product.quantity || 1;
    } else {
      this.cart.push({ ...product, quantity: product.quantity || 1 });
    }
    
    this.saveCart();
    this.updateCartUI();
    this.showAddToCartNotification(product.name);
  }

  removeFromCart(productId) {
    this.cart = this.cart.filter(item => item.id !== productId);
    this.saveCart();
    this.updateCartUI();
  }

  updateQuantity(productId, quantity) {
    const item = this.cart.find(item => item.id === productId);
    if (item) {
      item.quantity = Math.max(1, quantity);
      this.saveCart();
      this.updateCartUI();
    }
  }

  getCartTotal() {
    return this.cart.reduce((total, item) => total + (item.price * item.quantity), 0);
  }

  getCartCount() {
    return this.cart.reduce((count, item) => count + item.quantity, 0);
  }

  saveCart() {
    localStorage.setItem('bitenation_cart', JSON.stringify(this.cart));
  }

  updateCartUI() {
    if (this.cartCount) {
      this.cartCount.textContent = this.getCartCount();
    }
    if (this.cartTotal) {
      this.cartTotal.textContent = `KES ${this.getCartTotal().toFixed(2)}`;
    }
  }

  clearCart() {
    this.cart = [];
    this.saveCart();
    this.updateCartUI();
  }

  showAddToCartNotification(productName) {
    const notification = document.createElement('div');
    notification.className = 'cart-notification';
    notification.innerHTML = `
      <svg class="notification-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor">
        <polyline points="20 6 9 17 4 12"></polyline>
      </svg>
      <span>${productName} added to cart!</span>
    `;
    document.body.appendChild(notification);
    setTimeout(() => notification.remove(), 3000);
  }

  getCart() {
    return this.cart;
  }
}

// Initialize cart manager
const cartManager = new CartManager();
