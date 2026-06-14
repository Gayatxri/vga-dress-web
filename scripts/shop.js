// scripts/shop.js
import { listenProducts } from './firebase.js';

const grid = document.getElementById('products-grid');
const resultsCount = document.getElementById('results-count');
const category = document.getElementById('filter-category');
const minPrice = document.getElementById('filter-min');
const maxPrice = document.getElementById('filter-max');
const priceRangeMin = document.getElementById('price-range-min');
const priceRangeMax = document.getElementById('price-range-max');
const priceRangeDisplay = document.getElementById('price-range-display');
const minNumeric = document.getElementById('filter-min');
const maxNumeric = document.getElementById('filter-max');
const sortBy = document.getElementById('sort-by');
const clearBtn = document.getElementById('clear-filters');
const searchInput = document.getElementById('q-shop');
const loadingEl = document.getElementById('products-loading');
const errorEl = document.getElementById('products-error');

let currentUnsub = null;
let currentFilters = {};
let loadTimer = null;
let waitingForFirst = false;

function renderProducts(items) {
  resultsCount.textContent = items.length;
  if (!items.length) {
    grid.innerHTML = '<div class="card">No dresses available.</div>';
    return;
  }

  grid.innerHTML = items.map(item => {
    const img = item.imageBase64 || item.image || 'https://images.unsplash.com/photo-1520975915818-7f6f3f3b0b7b?q=80&w=800&auto=format&fit=crop&ixlib=rb-4.0.3&s=placeholder';
    const price = item.price ? `₹${item.price}` : '—';
    const badge = item.badge ? `<span class="badge">${item.badge}</span>` : '';
    return `
      <article class="product-card">
        <div class="product-media"><img src="${img}" alt="${escapeHtml(item.title||'Dress')}"></div>
        <div>
          <h3 class="product-title">${escapeHtml(item.title||'Untitled')}</h3>
          <div class="product-meta"><span class="price">${price}</span>${badge}</div>
        </div>
        <div class="card-actions">
          <button class="btn btn-add">Add to cart</button>
          <button class="btn btn-fav">♡</button>
        </div>
      </article>
    `;
  }).join('');
}

function escapeHtml(s){ return String(s).replace(/[&<>"']/g, (c)=>({
  '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":"&#39;"
})[c]); }

function applyFilters() {
  if (currentUnsub) currentUnsub();
  currentFilters = {
    category: category.value || undefined,
    minPrice: (priceRangeMin && priceRangeMin.value) ? Number(priceRangeMin.value) : undefined,
    maxPrice: (priceRangeMax && priceRangeMax.value) ? Number(priceRangeMax.value) : undefined,
    sort: sortBy.value || undefined,
    search: searchInput.value ? searchInput.value.trim() : undefined
  };
  // show loading UI and clear error
  if (loadingEl) loadingEl.classList.remove('hidden');
  if (errorEl) { errorEl.classList.add('hidden'); errorEl.textContent = ''; }

  waitingForFirst = true;
  if (loadTimer) clearTimeout(loadTimer);
  loadTimer = setTimeout(() => {
    if (waitingForFirst) {
      // show timeout error
      if (loadingEl) loadingEl.classList.add('hidden');
      if (errorEl) { errorEl.textContent = 'Something went wrong. Please refresh the page.'; errorEl.classList.remove('hidden'); }
      waitingForFirst = false;
    }
  }, 8000);

  currentUnsub = listenProducts(currentFilters, (items) => {
    if (waitingForFirst) {
      waitingForFirst = false;
      if (loadTimer) clearTimeout(loadTimer);
      if (loadingEl) loadingEl.classList.add('hidden');
      if (errorEl) { errorEl.classList.add('hidden'); errorEl.textContent = ''; }
    }
    renderProducts(items);
  });
}

category.addEventListener('change', applyFilters);
if (priceRangeMin) priceRangeMin.addEventListener('input', onPriceRangeChange);
if (priceRangeMax) priceRangeMax.addEventListener('input', onPriceRangeChange);
function onPriceRangeChange(){
  // ensure min <= max
  let a = Number(priceRangeMin.value);
  let b = Number(priceRangeMax.value);
  if (a > b) {
    // swap
    const tmp = a; a = b; b = tmp;
    priceRangeMin.value = a; priceRangeMax.value = b;
  }
  if (priceRangeDisplay) priceRangeDisplay.textContent = `₹${a} - ₹${b}`;
  // mirror into hidden numeric inputs for compatibility
  if (minNumeric) minNumeric.value = a;
  if (maxNumeric) maxNumeric.value = b;
  applyFilters();
}

// numeric inputs update sliders (two-way)
if (minNumeric) minNumeric.addEventListener('input', ()=>{
  let v = Number(minNumeric.value || 0);
  const maxV = Number(maxNumeric && maxNumeric.value ? maxNumeric.value : priceRangeMax.max || 5000);
  if (v > maxV) v = maxV;
  if (v < Number(priceRangeMin.min || 0)) v = Number(priceRangeMin.min || 0);
  priceRangeMin.value = v;
  if (priceRangeDisplay) priceRangeDisplay.textContent = `₹${v} - ₹${Number(priceRangeMax.value)}`;
  applyFilters();
});

if (maxNumeric) maxNumeric.addEventListener('input', ()=>{
  let v = Number(maxNumeric.value || 0);
  const minV = Number(minNumeric && minNumeric.value ? minNumeric.value : priceRangeMin.min || 0);
  if (v < minV) v = minV;
  if (v > Number(priceRangeMax.max || 5000)) v = Number(priceRangeMax.max || 5000);
  priceRangeMax.value = v;
  if (priceRangeDisplay) priceRangeDisplay.textContent = `₹${Number(priceRangeMin.value)} - ₹${v}`;
  applyFilters();
});

sortBy.addEventListener('change', applyFilters);
clearBtn.addEventListener('click', () => {
  category.value = '';
  if (typeof minPrice !== 'undefined' && minPrice) minPrice.value = '';
  maxPrice.value = '';
  sortBy.value = 'createdAt';
  searchInput.value = '';
  applyFilters();
});
searchInput.addEventListener('input', debounce(applyFilters, 350));

// Start initial listener
// initialize display values
if (priceRangeMin && priceRangeMax && priceRangeDisplay) priceRangeDisplay.textContent = `₹${priceRangeMin.value} - ₹${priceRangeMax.value}`;
applyFilters();

// Utility: debounce
function debounce(fn, ms){
  let t;
  return (...args)=>{ clearTimeout(t); t = setTimeout(()=>fn(...args), ms); };
}
