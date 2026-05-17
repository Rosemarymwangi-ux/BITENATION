// Customer Authentication & Account Manager
class AuthManager {
  constructor() {
    this.currentUser = JSON.parse(localStorage.getItem('bitenation_user')) || null;
    this.initAuthUI();
    this.setupAuthListeners();
  }

  initAuthUI() {
    this.createAuthModal();
  }

  createAuthModal() {
    if (document.getElementById('authModal')) return;

    const modal = document.createElement('div');
    modal.id = 'authModal';
    modal.className = 'auth-modal';
    modal.innerHTML = `
      <div class="auth-modal-content">
        <button class="auth-close" aria-label="Close">&times;</button>
        
        <div class="auth-tabs">
          <button class="auth-tab-btn active" data-tab="login">Sign In</button>
          <button class="auth-tab-btn" data-tab="register">Create Account</button>
        </div>

        <!-- Login Form -->
        <div id="loginTab" class="auth-tab-content active">
          <form id="loginForm" class="auth-form">
            <div class="form-group">
              <label for="loginEmail">Email</label>
              <input type="email" id="loginEmail" name="email" required placeholder="your@email.com">
            </div>
            <div class="form-group">
              <label for="loginPassword">Password</label>
              <input type="password" id="loginPassword" name="password" required placeholder="••••••••">
            </div>
            <button type="submit" class="button button-primary">Sign In</button>
            <p class="auth-link">Forgot password? <a href="#" id="forgotPasswordLink">Reset here</a></p>
          </form>
        </div>

        <!-- Register Form -->
        <div id="registerTab" class="auth-tab-content">
          <form id="registerForm" class="auth-form">
            <div class="form-group">
              <label for="registerName">Full Name</label>
              <input type="text" id="registerName" name="name" required placeholder="John Doe">
            </div>
            <div class="form-group">
              <label for="registerPhone">Phone Number</label>
              <input type="tel" id="registerPhone" name="phone" required placeholder="+254 712 345 678">
            </div>
            <div class="form-group">
              <label for="registerEmail">Email</label>
              <input type="email" id="registerEmail" name="email" required placeholder="your@email.com">
            </div>
            <div class="form-group">
              <label for="registerPassword">Password</label>
              <input type="password" id="registerPassword" name="password" required placeholder="••••••••">
            </div>
            <button type="submit" class="button button-primary">Create Account</button>
          </form>
        </div>
      </div>
    `;

    document.body.appendChild(modal);
    this.attachAuthListeners();
  }

  attachAuthListeners() {
    const modal = document.getElementById('authModal');
    const closeBtn = modal.querySelector('.auth-close');
    const tabButtons = modal.querySelectorAll('.auth-tab-btn');
    const loginForm = document.getElementById('loginForm');
    const registerForm = document.getElementById('registerForm');

    closeBtn.addEventListener('click', () => this.closeModal());

    tabButtons.forEach(btn => {
      btn.addEventListener('click', (e) => {
        tabButtons.forEach(b => b.classList.remove('active'));
        e.target.classList.add('active');
        
        const tabName = e.target.getAttribute('data-tab');
        document.querySelectorAll('.auth-tab-content').forEach(tab => {
          tab.classList.remove('active');
        });
        document.getElementById(tabName + 'Tab').classList.add('active');
      });
    });

    if (loginForm) {
      loginForm.addEventListener('submit', (e) => {
        e.preventDefault();
        this.handleLogin(loginForm);
      });
    }

    if (registerForm) {
      registerForm.addEventListener('submit', (e) => {
        e.preventDefault();
        this.handleRegister(registerForm);
      });
    }

    // Close modal when clicking outside
    modal.addEventListener('click', (e) => {
      if (e.target === modal) this.closeModal();
    });
  }

  handleLogin(form) {
    const email = form.querySelector('input[name="email"]').value;
    const password = form.querySelector('input[name="password"]').value;

    // Firebase authentication (if available)
    if (typeof firebase !== 'undefined') {
      firebase.auth().signInWithEmailAndPassword(email, password)
        .then(userCredential => {
          this.setCurrentUser(userCredential.user);
          this.closeModal();
          this.showNotification('Welcome back!');
        })
        .catch(error => {
          this.showError(error.message);
        });
    } else {
      // Fallback: Local authentication
      const user = { email, id: Date.now(), timestamp: new Date() };
      this.setCurrentUser(user);
      this.closeModal();
      this.showNotification('Signed in successfully!');
    }
  }

  handleRegister(form) {
    const name = form.querySelector('input[name="name"]').value;
    const phone = form.querySelector('input[name="phone"]').value;
    const email = form.querySelector('input[name="email"]').value;
    const password = form.querySelector('input[name="password"]').value;

    if (typeof firebase !== 'undefined') {
      firebase.auth().createUserWithEmailAndPassword(email, password)
        .then(userCredential => {
          const user = {
            id: userCredential.user.uid,
            name,
            phone,
            email,
            createdAt: new Date()
          };
          this.setCurrentUser(user);
          this.closeModal();
          this.showNotification('Account created successfully!');
        })
        .catch(error => {
          this.showError(error.message);
        });
    } else {
      // Fallback: Local storage
      const user = { name, phone, email, id: Date.now(), createdAt: new Date() };
      this.setCurrentUser(user);
      this.closeModal();
      this.showNotification('Account created successfully!');
    }
  }

  setCurrentUser(user) {
    this.currentUser = user;
    localStorage.setItem('bitenation_user', JSON.stringify(user));
    this.updateUserUI();
  }

  updateUserUI() {
    const authBtn = document.getElementById('authBtn');
    if (this.currentUser && authBtn) {
      authBtn.innerHTML = `
        <span class="user-avatar">${this.currentUser.name?.charAt(0) || 'U'}</span>
        <span class="user-name">${this.currentUser.name || this.currentUser.email.split('@')[0]}</span>
      `;
      authBtn.classList.add('authenticated');
    }
  }

  openModal() {
    const modal = document.getElementById('authModal');
    if (modal) modal.classList.add('open');
  }

  closeModal() {
    const modal = document.getElementById('authModal');
    if (modal) modal.classList.remove('open');
  }

  logout() {
    this.currentUser = null;
    localStorage.removeItem('bitenation_user');
    this.updateUserUI();
    this.showNotification('Signed out successfully');
  }

  showNotification(message) {
    const notification = document.createElement('div');
    notification.className = 'auth-notification success';
    notification.textContent = message;
    document.body.appendChild(notification);
    setTimeout(() => notification.remove(), 3000);
  }

  showError(message) {
    const notification = document.createElement('div');
    notification.className = 'auth-notification error';
    notification.textContent = message;
    document.body.appendChild(notification);
    setTimeout(() => notification.remove(), 3000);
  }

  setupAuthListeners() {
    const authBtn = document.getElementById('authBtn');
    if (authBtn) {
      authBtn.addEventListener('click', () => {
        if (this.currentUser) {
          this.showUserMenu();
        } else {
          this.openModal();
        }
      });
    }
  }

  showUserMenu() {
    const menu = document.createElement('div');
    menu.className = 'user-menu';
    menu.innerHTML = `
      <a href="#" id="myAccountLink">My Account</a>
      <a href="#" id="myOrdersLink">My Orders</a>
      <a href="#" id="logoutLink">Logout</a>
    `;
    document.body.appendChild(menu);

    document.getElementById('logoutLink').addEventListener('click', (e) => {
      e.preventDefault();
      this.logout();
      menu.remove();
    });

    setTimeout(() => menu.remove(), 5000);
  }

  isAuthenticated() {
    return this.currentUser !== null;
  }

  getCurrentUser() {
    return this.currentUser;
  }
}

// Initialize auth manager
const authManager = new AuthManager();
