// Admin Dashboard Manager
class AdminDashboard {
  constructor() {
    this.isAdmin = false;
    this.adminUser = null;
    this.orders = [];
    this.init();
  }

  init() {
    // Check if user is admin
    const user = JSON.parse(localStorage.getItem('bitenation_user'));
    this.isAdmin = user?.isAdmin === true;
    this.adminUser = user;
  }

  openDashboard() {
    if (!this.isAdmin) {
      alert('Admin access required');
      return;
    }

    const dashboard = document.createElement('div');
    dashboard.className = 'admin-dashboard-modal';
    dashboard.innerHTML = `
      <div class="admin-dashboard">
        <div class="admin-header">
          <h2>Bite Nation Admin Dashboard</h2>
          <button class="admin-close" aria-label="Close">&times;</button>
        </div>

        <div class="admin-tabs">
          <button class="admin-tab-btn active" data-tab="orders">Orders</button>
          <button class="admin-tab-btn" data-tab="menu">Menu Items</button>
          <button class="admin-tab-btn" data-tab="analytics">Analytics</button>
          <button class="admin-tab-btn" data-tab="settings">Settings</button>
        </div>

        <!-- Orders Tab -->
        <div id="ordersTab" class="admin-tab-content active">
          <div class="admin-section">
            <h3>Recent Orders</h3>
            <div id="ordersContainer" class="orders-list">
              <p>Loading orders...</p>
            </div>
          </div>
        </div>

        <!-- Menu Items Tab -->
        <div id="menuTab" class="admin-tab-content">
          <div class="admin-section">
            <h3>Menu Items</h3>
            <button id="addMenuItemBtn" class="button button-primary">Add New Item</button>
            <div id="menuItemsContainer" class="menu-items-list">
              <p>Loading menu items...</p>
            </div>
          </div>
        </div>

        <!-- Analytics Tab -->
        <div id="analyticsTab" class="admin-tab-content">
          <div class="admin-section">
            <h3>Sales Analytics</h3>
            <div class="analytics-grid">
              <div class="analytics-card">
                <h4>Total Revenue</h4>
                <p id="totalRevenue" class="analytics-value">KES 0.00</p>
              </div>
              <div class="analytics-card">
                <h4>Total Orders</h4>
                <p id="totalOrders" class="analytics-value">0</p>
              </div>
              <div class="analytics-card">
                <h4>Average Order Value</h4>
                <p id="averageOrderValue" class="analytics-value">KES 0.00</p>
              </div>
              <div class="analytics-card">
                <h4>Pending Orders</h4>
                <p id="pendingOrders" class="analytics-value">0</p>
              </div>
            </div>
            <div id="chartContainer">
              <canvas id="salesChart"></canvas>
            </div>
          </div>
        </div>

        <!-- Settings Tab -->
        <div id="settingsTab" class="admin-tab-content">
          <div class="admin-section">
            <h3>Admin Settings</h3>
            <form id="adminSettingsForm">
              <div class="form-group">
                <label for="restaurantName">Restaurant Name</label>
                <input type="text" id="restaurantName" placeholder="Bite Nation">
              </div>
              <div class="form-group">
                <label for="deliveryFee">Delivery Fee (KES)</label>
                <input type="number" id="deliveryFee" placeholder="200">
              </div>
              <div class="form-group">
                <label for="minOrderAmount">Minimum Order Amount (KES)</label>
                <input type="number" id="minOrderAmount" placeholder="500">
              </div>
              <button type="submit" class="button button-primary">Save Settings</button>
            </form>
          </div>
        </div>
      </div>
    `;

    document.body.appendChild(dashboard);
    this.attachDashboardListeners(dashboard);
    this.loadOrders();
    this.loadMenuItems();
    this.loadAnalytics();
  }

  attachDashboardListeners(dashboard) {
    const closeBtn = dashboard.querySelector('.admin-close');
    const tabButtons = dashboard.querySelectorAll('.admin-tab-btn');
    const settingsForm = document.getElementById('adminSettingsForm');

    closeBtn.addEventListener('click', () => {
      dashboard.remove();
    });

    tabButtons.forEach(btn => {
      btn.addEventListener('click', (e) => {
        tabButtons.forEach(b => b.classList.remove('active'));
        e.target.classList.add('active');

        const tabName = e.target.getAttribute('data-tab');
        document.querySelectorAll('.admin-tab-content').forEach(content => {
          content.classList.remove('active');
        });
        document.getElementById(tabName + 'Tab').classList.add('active');
      });
    });

    if (settingsForm) {
      settingsForm.addEventListener('submit', (e) => {
        e.preventDefault();
        this.saveSettings(settingsForm);
      });
    }

    const addMenuBtn = document.getElementById('addMenuItemBtn');
    if (addMenuBtn) {
      addMenuBtn.addEventListener('click', () => this.showAddMenuItemForm());
    }
  }

  loadOrders() {
    const container = document.getElementById('ordersContainer');
    // Fetch from Firebase or local storage
    const orders = JSON.parse(localStorage.getItem('bitenation_orders')) || [];
    
    if (orders.length === 0) {
      container.innerHTML = '<p>No orders yet</p>';
      return;
    }

    container.innerHTML = orders.map(order => `
      <div class="order-item">
        <div class="order-header">
          <strong>Order #${order.id}</strong>
          <span class="order-status ${order.status}">${order.status}</span>
        </div>
        <p>Customer: ${order.customerName}</p>
        <p>Amount: KES ${order.total.toFixed(2)}</p>
        <p>Items: ${order.items.length}</p>
        <div class="order-actions">
          <button class="button-small" onclick="adminDashboard.updateOrderStatus('${order.id}', 'preparing')">Preparing</button>
          <button class="button-small" onclick="adminDashboard.updateOrderStatus('${order.id}', 'ready')">Ready</button>
          <button class="button-small" onclick="adminDashboard.updateOrderStatus('${order.id}', 'delivered')">Delivered</button>
        </div>
      </div>
    `).join('');
  }

  loadMenuItems() {
    const container = document.getElementById('menuItemsContainer');
    const menuCards = Array.from(document.querySelectorAll('.menu-card'));
    
    if (menuCards.length === 0) {
      container.innerHTML = '<p>No menu items</p>';
      return;
    }

    container.innerHTML = menuCards.map((card, index) => {
      const name = card.querySelector('h3')?.textContent || 'Unnamed';
      const price = card.querySelector('.price')?.textContent || '0';
      return `
        <div class="menu-item-admin">
          <div>
            <strong>${name}</strong>
            <p>${price}</p>
          </div>
          <div class="menu-item-actions">
            <button class="button-small" onclick="adminDashboard.editMenuItem(${index})">Edit</button>
            <button class="button-small" onclick="adminDashboard.deleteMenuItem(${index})">Delete</button>
          </div>
        </div>
      `;
    }).join('');
  }

  loadAnalytics() {
    const orders = JSON.parse(localStorage.getItem('bitenation_orders')) || [];
    
    const totalRevenue = orders.reduce((sum, order) => sum + (order.total || 0), 0);
    const totalOrders = orders.length;
    const averageOrderValue = totalOrders > 0 ? totalRevenue / totalOrders : 0;
    const pendingOrders = orders.filter(o => o.status === 'pending').length;

    document.getElementById('totalRevenue').textContent = `KES ${totalRevenue.toFixed(2)}`;
    document.getElementById('totalOrders').textContent = totalOrders;
    document.getElementById('averageOrderValue').textContent = `KES ${averageOrderValue.toFixed(2)}`;
    document.getElementById('pendingOrders').textContent = pendingOrders;
  }

  updateOrderStatus(orderId, status) {
    const orders = JSON.parse(localStorage.getItem('bitenation_orders')) || [];
    const order = orders.find(o => o.id === orderId);
    
    if (order) {
      order.status = status;
      localStorage.setItem('bitenation_orders', JSON.stringify(orders));
      this.loadOrders();
      
      // Notify customer via WebSocket or Firebase
      this.notifyCustomer(orderId, `Your order status: ${status}`);
    }
  }

  showAddMenuItemForm() {
    const form = document.createElement('div');
    form.className = 'menu-item-form-modal';
    form.innerHTML = `
      <div class="form-modal">
        <h4>Add Menu Item</h4>
        <form id="menuItemForm">
          <input type="text" placeholder="Item Name" required>
          <input type="number" placeholder="Price" required>
          <textarea placeholder="Description" rows="3"></textarea>
          <select>
            <option>Burgers</option>
            <option>Pizza</option>
            <option>Chicken</option>
            <option>Drinks</option>
            <option>Fries</option>
          </select>
          <button type="submit" class="button button-primary">Add Item</button>
          <button type="button" class="button button-secondary" onclick="this.closest('.menu-item-form-modal').remove()">Cancel</button>
        </form>
      </div>
    `;
    document.body.appendChild(form);
  }

  editMenuItem(index) {
    alert(`Edit menu item ${index + 1}`);
  }

  deleteMenuItem(index) {
    if (confirm('Are you sure you want to delete this item?')) {
      alert(`Delete menu item ${index + 1}`);
    }
  }

  saveSettings(form) {
    const settings = {
      restaurantName: form.querySelector('#restaurantName').value,
      deliveryFee: parseFloat(form.querySelector('#deliveryFee').value),
      minOrderAmount: parseFloat(form.querySelector('#minOrderAmount').value)
    };
    localStorage.setItem('bitenation_admin_settings', JSON.stringify(settings));
    alert('Settings saved successfully!');
  }

  notifyCustomer(orderId, message) {
    // Implementation for WebSocket or Firebase messaging
    console.log(`Notifying customer of order ${orderId}: ${message}`);
  }
}

// Initialize admin dashboard
const adminDashboard = new AdminDashboard();
