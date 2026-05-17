// Live Order Tracking Manager
class OrderTrackingManager {
  constructor() {
    this.orders = JSON.parse(localStorage.getItem('bitenation_orders')) || [];
    this.trackingSocket = null;
    this.setupRealtimeUpdates();
  }

  setupRealtimeUpdates() {
    // WebSocket setup for real-time updates
    // If using Firebase, use Firestore listeners instead
    if (typeof firebase !== 'undefined' && firebase.firestore) {
      this.setupFirestoreListeners();
    }
  }

  setupFirestoreListeners() {
    const db = firebase.firestore();
    
    // Listen to orders collection
    db.collection('orders').onSnapshot(snapshot => {
      snapshot.docChanges().forEach(change => {
        if (change.type === 'added' || change.type === 'modified') {
          const order = { id: change.doc.id, ...change.doc.data() };
          this.updateOrderInMemory(order);
          this.updateTrackingUI(order);
        }
      });
    });
  }

  createOrderTrackingUI(orderId) {
    const trackingContainer = document.createElement('div');
    trackingContainer.className = 'order-tracking-container';
    trackingContainer.id = `tracking-${orderId}`;
    trackingContainer.innerHTML = `
      <div class="order-tracking">
        <h3>Order #${orderId}</h3>
        <div class="tracking-timeline">
          <div class="tracking-step completed" data-step="confirmed">
            <div class="tracking-dot"></div>
            <div class="tracking-label">
              <p class="tracking-title">Order Confirmed</p>
              <p class="tracking-time" id="time-confirmed">Just now</p>
            </div>
          </div>

          <div class="tracking-step" data-step="preparing">
            <div class="tracking-dot"></div>
            <div class="tracking-label">
              <p class="tracking-title">Preparing Your Order</p>
              <p class="tracking-time" id="time-preparing">-</p>
            </div>
          </div>

          <div class="tracking-step" data-step="ready">
            <div class="tracking-dot"></div>
            <div class="tracking-label">
              <p class="tracking-title">Ready for Pickup/Delivery</p>
              <p class="tracking-time" id="time-ready">-</p>
            </div>
          </div>

          <div class="tracking-step" data-step="delivered">
            <div class="tracking-dot"></div>
            <div class="tracking-label">
              <p class="tracking-title">Delivered</p>
              <p class="tracking-time" id="time-delivered">-</p>
            </div>
          </div>
        </div>

        <div class="tracking-details">
          <div class="detail-item">
            <strong>Estimated Time</strong>
            <p id="estimatedTime">30 minutes</p>
          </div>
          <div class="detail-item">
            <strong>Driver</strong>
            <p id="driverName">Assigning driver...</p>
          </div>
          <div class="detail-item">
            <strong>Contact</strong>
            <button class="button button-small" id="contactDriver">Contact Driver</button>
          </div>
        </div>

        <div class="tracking-map">
          <div id="mapContainer" style="width: 100%; height: 300px; background: #ddd; border-radius: 8px; display: flex; align-items: center; justify-content: center;">
            <p>Map integration coming soon</p>
          </div>
        </div>
      </div>
    `;
    return trackingContainer;
  }

  updateTrackingUI(order) {
    const trackingContainer = document.getElementById(`tracking-${order.id}`);
    if (!trackingContainer) return;

    // Update timeline steps
    const steps = trackingContainer.querySelectorAll('.tracking-step');
    const statusOrder = ['confirmed', 'preparing', 'ready', 'delivered'];
    const currentStatusIndex = statusOrder.indexOf(order.status);

    steps.forEach((step, index) => {
      if (index <= currentStatusIndex) {
        step.classList.add('completed');
      } else {
        step.classList.remove('completed');
      }

      // Update timestamps
      const stepStatus = step.getAttribute('data-step');
      if (order.timestamps && order.timestamps[stepStatus]) {
        const timeEl = step.querySelector('.tracking-time');
        timeEl.textContent = this.formatTime(order.timestamps[stepStatus]);
      }
    });

    // Update estimated time
    if (order.estimatedTime) {
      document.getElementById('estimatedTime').textContent = order.estimatedTime;
    }

    // Update driver info
    if (order.driver) {
      document.getElementById('driverName').textContent = order.driver.name;
      const contactBtn = document.getElementById('contactDriver');
      contactBtn.addEventListener('click', () => {
        this.contactDriver(order.driver);
      });
    }
  }

  updateOrderInMemory(order) {
    const existingIndex = this.orders.findIndex(o => o.id === order.id);
    if (existingIndex > -1) {
      this.orders[existingIndex] = order;
    } else {
      this.orders.push(order);
    }
    localStorage.setItem('bitenation_orders', JSON.stringify(this.orders));
  }

  createOrder(cartItems, customerInfo, paymentMethod) {
    const orderId = `ORD-${Date.now()}`;
    const total = cartItems.reduce((sum, item) => sum + (item.price * item.quantity), 0);

    const order = {
      id: orderId,
      items: cartItems,
      customerInfo,
      paymentMethod,
      total,
      status: 'pending',
      timestamps: {
        confirmed: new Date()
      },
      createdAt: new Date(),
      estimatedTime: '30 minutes'
    };

    this.orders.push(order);
    localStorage.setItem('bitenation_orders', JSON.stringify(this.orders));

    // Save to Firebase if available
    if (typeof firebase !== 'undefined' && firebase.firestore) {
      firebase.firestore().collection('orders').doc(orderId).set(order);
    }

    return order;
  }

  getOrderStatus(orderId) {
    return this.orders.find(o => o.id === orderId);
  }

  cancelOrder(orderId) {
    const order = this.orders.find(o => o.id === orderId);
    if (order && (order.status === 'pending' || order.status === 'confirmed')) {
      order.status = 'cancelled';
      localStorage.setItem('bitenation_orders', JSON.stringify(this.orders));
      
      // Update Firebase
      if (typeof firebase !== 'undefined' && firebase.firestore) {
        firebase.firestore().collection('orders').doc(orderId).update({ status: 'cancelled' });
      }
      
      return true;
    }
    return false;
  }

  contactDriver(driver) {
    const message = `Hi, I'd like to track my order. My contact is available.`;
    const phone = driver.phone;
    
    // Open WhatsApp or phone call
    window.open(`https://wa.me/${phone}?text=${encodeURIComponent(message)}`, '_blank');
  }

  formatTime(timestamp) {
    if (!timestamp) return '-';
    const date = typeof timestamp === 'string' ? new Date(timestamp) : timestamp;
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    return `${hours}:${minutes}`;
  }

  getCustomerOrders(customerId) {
    return this.orders.filter(o => o.customerInfo?.id === customerId);
  }

  showMyOrders() {
    const user = authManager.getCurrentUser();
    if (!user) {
      alert('Please log in to view your orders');
      return;
    }

    const orders = this.getCustomerOrders(user.id);
    const modal = document.createElement('div');
    modal.className = 'orders-modal';
    modal.innerHTML = `
      <div class="orders-modal-content">
        <h3>My Orders</h3>
        <button class="modal-close" aria-label="Close">&times;</button>
        <div class="orders-list">
          ${orders.length === 0 ? '<p>No orders yet</p>' : orders.map(order => `
            <div class="order-card">
              <div class="order-header">
                <strong>#${order.id}</strong>
                <span class="status-badge ${order.status}">${order.status.toUpperCase()}</span>
              </div>
              <p>Date: ${new Date(order.createdAt).toLocaleDateString()}</p>
              <p>Items: ${order.items.length}</p>
              <p>Total: KES ${order.total.toFixed(2)}</p>
              <button class="button button-small" onclick="orderTrackingManager.showTracking('${order.id}')">Track Order</button>
            </div>
          `).join('')}
        </div>
      </div>
    `;

    document.body.appendChild(modal);
    modal.querySelector('.modal-close').addEventListener('click', () => {
      modal.remove();
    });
  }

  showTracking(orderId) {
    const order = this.getOrderStatus(orderId);
    if (!order) {
      alert('Order not found');
      return;
    }

    const modal = document.createElement('div');
    modal.className = 'tracking-modal';
    const trackingUI = this.createOrderTrackingUI(orderId);
    modal.appendChild(trackingUI);

    const closeBtn = document.createElement('button');
    closeBtn.className = 'modal-close';
    closeBtn.textContent = '×';
    closeBtn.addEventListener('click', () => modal.remove());
    modal.insertBefore(closeBtn, modal.firstChild);

    document.body.appendChild(modal);
    this.updateTrackingUI(order);
  }
}

// Initialize order tracking manager
const orderTrackingManager = new OrderTrackingManager();
