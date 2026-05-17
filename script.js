const pageLoader = document.getElementById('pageLoader');
const navToggle = document.getElementById('navToggle');
const mobileMenu = document.getElementById('mobileMenu');
const filterButtons = document.querySelectorAll('.filter-button');
const menuGrid = document.getElementById('menuGrid');
const reservationForm = document.getElementById('reservationForm');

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
