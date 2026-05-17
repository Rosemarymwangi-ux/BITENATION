// Database Utilities for Firebase
class DatabaseManager {
  constructor() {
    this.db = typeof firebase !== 'undefined' ? firebase.firestore() : null;
  }

  // Save menu item
  async saveMenuItem(menuItem) {
    if (!this.db) {
      console.warn('Firebase not initialized');
      return;
    }
    try {
      const docRef = await this.db.collection('menu').add(menuItem);
      return docRef.id;
    } catch (error) {
      console.error('Error saving menu item:', error);
      throw error;
    }
  }

  // Get all menu items
  async getMenuItems() {
    if (!this.db) {
      return JSON.parse(localStorage.getItem('bitenation_menu')) || [];
    }
    try {
      const snapshot = await this.db.collection('menu').get();
      return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    } catch (error) {
      console.error('Error fetching menu items:', error);
      return [];
    }
  }

  // Update menu item
  async updateMenuItem(itemId, updates) {
    if (!this.db) return;
    try {
      await this.db.collection('menu').doc(itemId).update(updates);
    } catch (error) {
      console.error('Error updating menu item:', error);
      throw error;
    }
  }

  // Delete menu item
  async deleteMenuItem(itemId) {
    if (!this.db) return;
    try {
      await this.db.collection('menu').doc(itemId).delete();
    } catch (error) {
      console.error('Error deleting menu item:', error);
      throw error;
    }
  }

  // Save order
  async saveOrder(order) {
    if (!this.db) {
      const orders = JSON.parse(localStorage.getItem('bitenation_orders')) || [];
      orders.push(order);
      localStorage.setItem('bitenation_orders', JSON.stringify(orders));
      return order.id;
    }
    try {
      await this.db.collection('orders').doc(order.id).set(order);
      return order.id;
    } catch (error) {
      console.error('Error saving order:', error);
      throw error;
    }
  }

  // Get order by ID
  async getOrder(orderId) {
    if (!this.db) {
      const orders = JSON.parse(localStorage.getItem('bitenation_orders')) || [];
      return orders.find(o => o.id === orderId);
    }
    try {
      const doc = await this.db.collection('orders').doc(orderId).get();
      return doc.exists ? { id: doc.id, ...doc.data() } : null;
    } catch (error) {
      console.error('Error fetching order:', error);
      return null;
    }
  }

  // Get user orders
  async getUserOrders(userId) {
    if (!this.db) {
      const orders = JSON.parse(localStorage.getItem('bitenation_orders')) || [];
      return orders.filter(o => o.customerInfo?.id === userId);
    }
    try {
      const snapshot = await this.db.collection('orders')
        .where('customerInfo.id', '==', userId)
        .orderBy('createdAt', 'desc')
        .get();
      return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    } catch (error) {
      console.error('Error fetching user orders:', error);
      return [];
    }
  }

  // Save customer profile
  async saveCustomerProfile(userId, profile) {
    if (!this.db) {
      const profiles = JSON.parse(localStorage.getItem('bitenation_profiles')) || {};
      profiles[userId] = profile;
      localStorage.setItem('bitenation_profiles', JSON.stringify(profiles));
      return;
    }
    try {
      await this.db.collection('users').doc(userId).set(profile, { merge: true });
    } catch (error) {
      console.error('Error saving customer profile:', error);
      throw error;
    }
  }

  // Get customer profile
  async getCustomerProfile(userId) {
    if (!this.db) {
      const profiles = JSON.parse(localStorage.getItem('bitenation_profiles')) || {};
      return profiles[userId] || null;
    }
    try {
      const doc = await this.db.collection('users').doc(userId).get();
      return doc.exists ? doc.data() : null;
    } catch (error) {
      console.error('Error fetching customer profile:', error);
      return null;
    }
  }

  // Save review
  async saveReview(review) {
    if (!this.db) {
      const reviews = JSON.parse(localStorage.getItem('bitenation_reviews')) || [];
      reviews.push(review);
      localStorage.setItem('bitenation_reviews', JSON.stringify(reviews));
      return;
    }
    try {
      const docRef = await this.db.collection('reviews').add(review);
      return docRef.id;
    } catch (error) {
      console.error('Error saving review:', error);
      throw error;
    }
  }

  // Get menu reviews
  async getMenuItemReviews(itemId) {
    if (!this.db) {
      const reviews = JSON.parse(localStorage.getItem('bitenation_reviews')) || [];
      return reviews.filter(r => r.itemId === itemId);
    }
    try {
      const snapshot = await this.db.collection('reviews')
        .where('itemId', '==', itemId)
        .orderBy('createdAt', 'desc')
        .get();
      return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    } catch (error) {
      console.error('Error fetching reviews:', error);
      return [];
    }
  }

  // Get analytics data
  async getAnalyticsData() {
    if (!this.db) {
      const orders = JSON.parse(localStorage.getItem('bitenation_orders')) || [];
      return {
        totalOrders: orders.length,
        totalRevenue: orders.reduce((sum, o) => sum + (o.total || 0), 0),
        averageOrderValue: orders.length > 0 ? orders.reduce((sum, o) => sum + (o.total || 0), 0) / orders.length : 0,
        topItems: this.getTopSellingItems(orders)
      };
    }
    try {
      const ordersSnapshot = await this.db.collection('orders').get();
      const orders = ordersSnapshot.docs.map(doc => doc.data());
      
      return {
        totalOrders: orders.length,
        totalRevenue: orders.reduce((sum, o) => sum + (o.total || 0), 0),
        averageOrderValue: orders.length > 0 ? orders.reduce((sum, o) => sum + (o.total || 0), 0) / orders.length : 0,
        topItems: this.getTopSellingItems(orders)
      };
    } catch (error) {
      console.error('Error fetching analytics:', error);
      return null;
    }
  }

  getTopSellingItems(orders) {
    const itemCount = {};
    orders.forEach(order => {
      if (order.items) {
        order.items.forEach(item => {
          itemCount[item.name] = (itemCount[item.name] || 0) + item.quantity;
        });
      }
    });
    return Object.entries(itemCount)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([name, count]) => ({ name, count }));
  }

  // Save payment
  async savePayment(payment) {
    if (!this.db) {
      const payments = JSON.parse(localStorage.getItem('bitenation_payments')) || [];
      payments.push(payment);
      localStorage.setItem('bitenation_payments', JSON.stringify(payments));
      return;
    }
    try {
      await this.db.collection('payments').add(payment);
    } catch (error) {
      console.error('Error saving payment:', error);
      throw error;
    }
  }

  // Batch save items
  async batchSave(collection, items) {
    if (!this.db) {
      localStorage.setItem(`bitenation_${collection}`, JSON.stringify(items));
      return;
    }
    try {
      const batch = this.db.batch();
      items.forEach(item => {
        const docRef = this.db.collection(collection).doc(item.id);
        batch.set(docRef, item);
      });
      await batch.commit();
    } catch (error) {
      console.error(`Error batch saving to ${collection}:`, error);
      throw error;
    }
  }

  // Real-time listener for orders
  onOrderUpdates(userId, callback) {
    if (!this.db) return;
    try {
      return this.db.collection('orders')
        .where('customerInfo.id', '==', userId)
        .onSnapshot(snapshot => {
          const orders = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
          callback(orders);
        });
    } catch (error) {
      console.error('Error setting up order listener:', error);
    }
  }
}

// Initialize database manager
const databaseManager = new DatabaseManager();
