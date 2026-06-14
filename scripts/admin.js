// scripts/admin.js
import { listenProducts, addProduct, updateProduct, deleteProduct, onAuthState, signOutUser } from './firebase.js';

const form = document.getElementById('product-form');
const titleInput = document.getElementById('p-title');
const priceInput = document.getElementById('p-price');
const categoryInput = document.getElementById('p-category');
// badge removed; keep simple fields
const imageInput = document.getElementById('p-image');
const previewImg = document.getElementById('p-preview');
const stockInput = document.getElementById('p-stock');
const submitBtn = document.getElementById('submit-btn');
const cancelBtn = document.getElementById('cancel-edit');
const tableBody = document.querySelector('#products-table tbody');
const adminCount = document.getElementById('admin-count');
const toast = document.getElementById('toast');
const formTitle = document.getElementById('form-title');
// upload progress UI removed — storage uploads no longer used
const uploadError = document.getElementById('p-upload-error');

let editingId = null;

function showToast(msg, timeout = 3000) {
  toast.textContent = msg;
  toast.classList.remove('hidden');
  setTimeout(() => toast.classList.add('hidden'), timeout);
}

function renderProducts(items) {
  adminCount.textContent = items.length;
  tableBody.innerHTML = items.map(it => {
    const img = it.imageBase64 || it.image || '';
    const imgTag = img ? `<img src="${img}" class="table-img">` : '';
    return `
      <tr data-id="${it.id}">
        <td>${imgTag}</td>
        <td>${escapeHtml(it.title||'')}</td>
        <td>${escapeHtml(it.category||'')}</td>
        <td>₹${it.price||'0'}</td>
        <td>${it.stock||0}</td>
        <td class="tr-actions">
          <button class="btn btn-ghost btn-edit">Edit</button>
          <button class="btn btn-ghost btn-delete">Delete</button>
        </td>
      </tr>
    `;
  }).join('');

  // attach handlers
  tableBody.querySelectorAll('.btn-edit').forEach(btn => btn.addEventListener('click', onEdit));
  tableBody.querySelectorAll('.btn-delete').forEach(btn => btn.addEventListener('click', onDelete));
}

function escapeHtml(s){ return String(s||'').replace(/[&<>"']/g, (c)=>({
  '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":"&#39;"
})[c]); }

function onEdit(e){
  const tr = e.currentTarget.closest('tr');
  const id = tr.dataset.id;
  const cols = tr.querySelectorAll('td');
  const title = cols[1].textContent;
  const category = cols[2].textContent;
  const price = cols[3].textContent.replace('₹','');
  const stock = cols[4].textContent;

  editingId = id;
  titleInput.value = title;
  priceInput.value = price;
  categoryInput.value = category;
  stockInput.value = stock || 0;
  // clear badge omitted
  // show existing image preview if available
  if (tr.querySelector('img') && previewImg) { previewImg.src = tr.querySelector('img').src; previewImg.classList.remove('hidden'); }
  formTitle.textContent = 'Edit dress';
  submitBtn.textContent = 'Update dress';
  cancelBtn.classList.remove('hidden');
}

async function onDelete(e){
  const tr = e.currentTarget.closest('tr');
  const id = tr.dataset.id;
  if (!confirm('Delete this product?')) return;
  try {
    await deleteProduct(id);
    showToast('Deleted');
  } catch (err) {
    console.error(err);
    showToast('Delete failed');
  }
}

cancelBtn.addEventListener('click', () => {
  resetForm();
});

// image preview before upload
imageInput.addEventListener('change', () => {
  const file = imageInput.files && imageInput.files[0];
  // reset any previous error
  if (uploadError) { uploadError.style.display = 'none'; uploadError.textContent = ''; }
  if (!file) return;
  // scripts/admin.js (new)
  import { db, listenProducts, onAuthState, signOutUser } from './firebase.js';
  import {
    collection,
    addDoc,
    doc,
    updateDoc,
    deleteDoc,
    serverTimestamp
  } from 'https://www.gstatic.com/firebasejs/9.22.1/firebase-firestore.js';

  // DOM
  const form = document.getElementById('product-form');
  const titleInput = document.getElementById('p-title');
  const priceInput = document.getElementById('p-price');
  const categoryInput = document.getElementById('p-category');
  const imageInput = document.getElementById('p-image');
  const previewImg = document.getElementById('p-preview');
  const stockInput = document.getElementById('p-stock');
  const submitBtn = document.getElementById('submit-btn');
  const cancelBtn = document.getElementById('cancel-edit');
  const tableBody = document.querySelector('#products-table tbody');
  const adminCount = document.getElementById('admin-count');

  let editingId = null;

  function escapeHtml(s){ return String(s||'').replace(/[&<>"']/g, (c)=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":"&#39;"})[c]); }

  function renderProducts(items){
    if (adminCount) adminCount.textContent = items.length;
    if (!tableBody) return;
    tableBody.innerHTML = items.map(it=>{
      const img = it.imageBase64 || it.image || '';
      const imgTag = img ? `<img src="${img}" class="table-img">` : '';
      return `
        <tr data-id="${it.id}">
          <td>${imgTag}</td>
          <td>${escapeHtml(it.title||'')}</td>
          <td>${escapeHtml(it.category||'')}</td>
          <td>₹${it.price||0}</td>
          <td>${it.stock||0}</td>
          <td class="tr-actions">
            <button class="btn btn-ghost btn-edit">Edit</button>
            <button class="btn btn-ghost btn-delete">Delete</button>
          </td>
        </tr>`;
    }).join('');

    tableBody.querySelectorAll('.btn-edit').forEach(b=>b.addEventListener('click', onEdit));
    tableBody.querySelectorAll('.btn-delete').forEach(b=>b.addEventListener('click', onDelete));
  }

  function resetForm(){
    editingId = null;
    form && form.reset();
    if (previewImg) { previewImg.src = ''; previewImg.classList.add('hidden'); }
    form.querySelector('#p-upload-error') && (form.querySelector('#p-upload-error').style.display='none');
    formTitle && (formTitle.textContent = 'Add new dress');
    submitBtn && (submitBtn.textContent = 'Add dress');
    cancelBtn && cancelBtn.classList.add('hidden');
  }

  function onEdit(e){
    const tr = e.currentTarget.closest('tr');
    const id = tr.dataset.id;
    const cols = tr.querySelectorAll('td');
    const title = cols[1].textContent;
    const category = cols[2].textContent;
    const price = cols[3].textContent.replace('₹','');
    const stock = cols[4].textContent;
    editingId = id;
    titleInput.value = title; priceInput.value = price; categoryInput.value = category; stockInput.value = stock||0;
    if (tr.querySelector('img') && previewImg) { previewImg.src = tr.querySelector('img').src; previewImg.classList.remove('hidden'); }
    formTitle && (formTitle.textContent = 'Edit dress');
    submitBtn && (submitBtn.textContent = 'Update dress');
    cancelBtn && cancelBtn.classList.remove('hidden');
  }

  async function onDelete(e){
    const tr = e.currentTarget.closest('tr');
    const id = tr.dataset.id;
    if (!confirm('Delete this product?')) return;
    try { await deleteDoc(doc(db, 'dresses', id)); }
    catch(err){ console.error(err); alert('Delete failed'); }
  }

  // image preview + validation
  imageInput && imageInput.addEventListener('change', ()=>{
    const file = imageInput.files && imageInput.files[0];
    const uploadErrorEl = document.getElementById('p-upload-error');
    if (uploadErrorEl){ uploadErrorEl.style.display='none'; uploadErrorEl.textContent = ''; }
    if (!file) return;
    const allowed = ['image/jpeg','image/jpg','image/png','image/webp'];
    if (!allowed.includes(file.type)){
      if (uploadErrorEl){ uploadErrorEl.textContent = 'Invalid file type. Allowed: jpg, jpeg, png, webp.'; uploadErrorEl.style.display='block'; }
      imageInput.value = '';
      if (previewImg) { previewImg.src=''; previewImg.classList.add('hidden'); }
      return;
    }
    const maxSize = 2 * 1024 * 1024;
    if (file.size > maxSize){ if (uploadErrorEl){ uploadErrorEl.textContent = 'File too large. Maximum 2MB allowed.'; uploadErrorEl.style.display='block'; } imageInput.value=''; if (previewImg){ previewImg.src=''; previewImg.classList.add('hidden'); } return; }
    if (file && previewImg){ previewImg.src = URL.createObjectURL(file); previewImg.classList.remove('hidden'); }
  });

  // submit — convert to base64 and save to Firestore 'dresses' collection
  form && form.addEventListener('submit', async (ev)=>{
    ev.preventDefault();
    const name = titleInput.value.trim();
    const price = Number(priceInput.value) || 0;
    const category = categoryInput.value.trim();
    const stock = Number(stockInput.value) || 0;
    const keywords = (titleInput.value||'').toLowerCase().split(/\s+/).filter(Boolean);
    const file = imageInput.files && imageInput.files[0];
    try{
      let base64Image = null;
      if (file){
        base64Image = await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = (e) => resolve(e.target.result);
          reader.onerror = reject;
          reader.readAsDataURL(file);
        });
      }
      const docRef = await addDoc(collection(db, 'dresses'), {
        title: name,
        price,
        category,
        stock,
        keywords,
        imageBase64: base64Image,
        createdAt: new Date()
      });
      alert('Dress added successfully!');
      resetForm();
      // listener will update the table automatically
      return docRef.id;
    } catch(err){ console.error('save failed', err); alert('Save failed: '+(err && err.message?err.message:'unknown')); }
  });

  // protect admin and start listener
  onAuthState((user)=>{
    if (!user) { location.href = 'login.html'; return; }
    listenProducts({}, renderProducts);
  });

  // wire sign out button
  const signoutBtn = document.getElementById('signout-btn');
  if (signoutBtn) signoutBtn.addEventListener('click', async ()=>{ try { await signOutUser(); } catch(e){ console.error(e); } });
