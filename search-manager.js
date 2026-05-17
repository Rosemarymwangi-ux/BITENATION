// Food Search Manager
class SearchManager {
  constructor() {
    this.searchInput = document.getElementById('foodSearchInput');
    this.searchResults = document.getElementById('searchResults');
    this.menuCards = [];
    this.initSearch();
  }

  initSearch() {
    this.menuCards = Array.from(document.querySelectorAll('.menu-card'));
    
    if (this.searchInput) {
      this.searchInput.addEventListener('input', (e) => {
        this.performSearch(e.target.value);
      });
      
      // Clear button functionality
      const clearBtn = document.getElementById('searchClear');
      if (clearBtn) {
        clearBtn.addEventListener('click', () => {
          this.searchInput.value = '';
          this.clearSearch();
        });
      }
    }
  }

  performSearch(query) {
    const searchTerm = query.toLowerCase().trim();
    
    if (!searchTerm) {
      this.clearSearch();
      return;
    }

    const results = this.menuCards.filter(card => {
      const name = card.querySelector('h3')?.textContent.toLowerCase() || '';
      const description = card.querySelector('p')?.textContent.toLowerCase() || '';
      const category = card.getAttribute('data-category')?.toLowerCase() || '';
      
      return name.includes(searchTerm) || 
             description.includes(searchTerm) || 
             category.includes(searchTerm);
    });

    this.displayResults(results, searchTerm);
  }

  displayResults(results, query) {
    // Hide all menu cards
    this.menuCards.forEach(card => {
      card.style.display = 'none';
    });

    // Show matching results
    results.forEach(card => {
      card.style.display = '';
    });

    // Update result counter
    const resultCount = document.getElementById('resultCount');
    if (resultCount) {
      resultCount.textContent = `${results.length} result${results.length !== 1 ? 's' : ''} for "${query}"`;
    }
  }

  clearSearch() {
    this.menuCards.forEach(card => {
      card.style.display = '';
    });
    if (this.searchResults) {
      this.searchResults.innerHTML = '';
    }
  }
}

// Initialize search manager
const searchManager = new SearchManager();
