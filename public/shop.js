// public/shop.js
import { listenProducts } from './firebase.js';

const grid = document.getElementById('products-grid');
const resultsCount = document.getElementById('results-count');
const category = document.getElementById('filter-category');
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

let currentUnsub = null; let loadTimer = null; let waitingForFirst = false;

function escapeHtml(s){ return String(s||'').replace(/[&<>"]+/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]||c)); }

function renderProducts(items){ if (resultsCount) resultsCount.textContent = items.length; if (!items.length){ grid.innerHTML = '<div class="card">No dresses available.</div>'; return; } grid.innerHTML = items.map(item=>{ const img = item.imageBase64 || item.image || 'https://images.unsplash.com/photo-1520975915818-7f6f3f3b0b7b?q=80&w=800&auto=format&fit=crop&ixlib=rb-4.0.3&s=placeholder'; const price = item.price ? `₹${item.price}` : '—'; const badge = item.badge ? `<span class="badge">${item.badge}</span>` : ''; return `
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
  </article>`; }).join(''); }

function applyFilters(){ if (currentUnsub) currentUnsub(); const filters = { category: category && category.value ? category.value : undefined, minPrice: (priceRangeMin && priceRangeMin.value) ? Number(priceRangeMin.value) : undefined, maxPrice: (priceRangeMax && priceRangeMax.value) ? Number(priceRangeMax.value) : undefined, sort: sortBy && sortBy.value ? sortBy.value : undefined, search: searchInput && searchInput.value ? searchInput.value.trim() : undefined };
  if (loadingEl) loadingEl.classList.remove('hidden'); if (errorEl) { errorEl.classList.add('hidden'); errorEl.textContent = ''; }
  waitingForFirst = true; if (loadTimer) clearTimeout(loadTimer); loadTimer = setTimeout(()=>{ if (waitingForFirst){ if (loadingEl) loadingEl.classList.add('hidden'); if (errorEl){ errorEl.textContent = 'Something went wrong. Please refresh the page.'; errorEl.classList.remove('hidden'); } waitingForFirst = false; } }, 8000);
  currentUnsub = listenProducts(filters, (items)=>{ if (waitingForFirst){ waitingForFirst=false; if (loadTimer) clearTimeout(loadTimer); if (loadingEl) loadingEl.classList.add('hidden'); if (errorEl){ errorEl.classList.add('hidden'); errorEl.textContent=''; } } renderProducts(items); }); }

function onPriceRangeChange(){ if (!priceRangeMin || !priceRangeMax) return; let a = Number(priceRangeMin.value); let b = Number(priceRangeMax.value); if (a > b){ const tmp = a; a = b; b = tmp; priceRangeMin.value = a; priceRangeMax.value = b; } if (priceRangeDisplay) priceRangeDisplay.textContent = `₹${a} - ₹${b}`; if (minNumeric) minNumeric.value = a; if (maxNumeric) maxNumeric.value = b; applyFilters(); }

if (priceRangeMin) priceRangeMin.addEventListener('input', onPriceRangeChange);
if (priceRangeMax) priceRangeMax.addEventListener('input', onPriceRangeChange);

if (minNumeric) minNumeric.addEventListener('input', ()=>{ let v = Number(minNumeric.value||0); const maxV = Number(maxNumeric && maxNumeric.value ? maxNumeric.value : (priceRangeMax ? priceRangeMax.max : 5000)); if (v > maxV) v = maxV; if (v < Number(priceRangeMin ? priceRangeMin.min : 0)) v = Number(priceRangeMin ? priceRangeMin.min : 0); if (priceRangeMin) priceRangeMin.value = v; if (priceRangeDisplay) priceRangeDisplay.textContent = `₹${v} - ₹${Number(priceRangeMax ? priceRangeMax.value : maxV)}`; applyFilters(); });

if (maxNumeric) maxNumeric.addEventListener('input', ()=>{ let v = Number(maxNumeric.value||0); const minV = Number(minNumeric && minNumeric.value ? minNumeric.value : (priceRangeMin ? priceRangeMin.min : 0)); if (v < minV) v = minV; if (v > Number(priceRangeMax ? priceRangeMax.max : 5000)) v = Number(priceRangeMax ? priceRangeMax.max : 5000); if (priceRangeMax) priceRangeMax.value = v; if (priceRangeDisplay) priceRangeDisplay.textContent = `₹${Number(priceRangeMin ? priceRangeMin.value : minV)} - ₹${v}`; applyFilters(); });

sortBy && sortBy.addEventListener('change', applyFilters);
category && category.addEventListener('change', applyFilters);
clearBtn && clearBtn.addEventListener('click', ()=>{ if (category) category.value=''; if (minNumeric) minNumeric.value='0'; if (maxNumeric) maxNumeric.value = priceRangeMax ? priceRangeMax.max : '5000'; if (priceRangeMin) priceRangeMin.value = '0'; if (priceRangeMax) priceRangeMax.value = priceRangeMax ? priceRangeMax.max : '5000'; if (sortBy) sortBy.value = 'createdAt'; if (searchInput) searchInput.value=''; if (priceRangeDisplay) priceRangeDisplay.textContent = `₹${priceRangeMin ? priceRangeMin.value : 0} - ₹${priceRangeMax ? priceRangeMax.value : 5000}`; applyFilters(); });

searchInput && searchInput.addEventListener('input', debounce(applyFilters, 350));

if (priceRangeMin && priceRangeMax && priceRangeDisplay) priceRangeDisplay.textContent = `₹${priceRangeMin.value} - ₹${priceRangeMax.value}`;
applyFilters();

function debounce(fn, ms){ let t; return (...a)=>{ clearTimeout(t); t = setTimeout(()=>fn(...a), ms); }; }

// expose for debug
window._shop = { applyFilters };
