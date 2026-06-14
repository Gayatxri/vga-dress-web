import { db, listenProducts, onAuthState, signOutUser } from './firebase.js';
import {
  collection,
  addDoc,
  doc,
  deleteDoc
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
const formTitle = document.getElementById('form-title');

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

function onEdit(e){
  const tr = e.currentTarget.closest('tr');
  const id = tr.dataset.id;
  const cols = tr.querySelectorAll('td');
  const title = cols[1].textContent; const category = cols[2].textContent; const price = cols[3].textContent.replace('₹',''); const stock = cols[4].textContent;
  editingId = id;
  titleInput.value = title; priceInput.value = price; categoryInput.value = category; stockInput.value = stock||0;
  if (tr.querySelector('img') && previewImg) { previewImg.src = tr.querySelector('img').src; previewImg.classList.remove('hidden'); }
  formTitle.textContent = 'Edit dress'; submitBtn.textContent = 'Update dress'; cancelBtn.classList.remove('hidden');
}

async function onDelete(e){
  const tr = e.currentTarget.closest('tr');
  const id = tr.dataset.id;
  if (!confirm('Delete this product?')) return;
  try { await deleteDoc(doc(db, 'dresses', id)); alert('Deleted'); }
  catch(err){ console.error(err); alert('Delete failed'); }
}

cancelBtn && cancelBtn.addEventListener('click', ()=>resetForm());

// image preview + client-side validation
imageInput && imageInput.addEventListener('change', ()=>{
  const file = imageInput.files && imageInput.files[0];
  const uploadErrorEl = document.getElementById('p-upload-error');
  if (uploadErrorEl){ uploadErrorEl.style.display='none'; uploadErrorEl.textContent = ''; }
  if (!file) return;
  const allowed = ['image/jpeg','image/jpg','image/png','image/webp'];
  if (!allowed.includes(file.type)) { if(uploadErrorEl){uploadErrorEl.textContent='Invalid file type. Allowed: jpg, jpeg, png, webp.'; uploadErrorEl.style.display='block';} imageInput.value=''; if(previewImg){previewImg.src=''; previewImg.classList.add('hidden');} return; }
  const maxSize = 2*1024*1024; if (file.size > maxSize){ if(uploadErrorEl){uploadErrorEl.textContent='File too large. Maximum 2MB allowed.'; uploadErrorEl.style.display='block';} imageInput.value=''; if(previewImg){previewImg.src=''; previewImg.classList.add('hidden');} return; }
  if (file && previewImg){ previewImg.src = URL.createObjectURL(file); previewImg.classList.remove('hidden'); }
});

function resetForm(){ editingId = null; form && form.reset(); if(previewImg){previewImg.src=''; previewImg.classList.add('hidden');} if(document.getElementById('p-upload-error')){document.getElementById('p-upload-error').style.display='none'; document.getElementById('p-upload-error').textContent='';} formTitle.textContent='Add new dress'; submitBtn.textContent='Add dress'; cancelBtn.classList.add('hidden'); }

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
  } catch(err){ console.error('save failed', err); alert('Save failed: '+(err && err.message?err.message:'unknown')); }
});

onAuthState((user)=>{
  if (!user) { location.href = 'login.html'; return; }
  listenProducts({}, renderProducts);
});

const signoutBtn = document.getElementById('signout-btn');
if (signoutBtn) signoutBtn.addEventListener('click', async ()=>{ try { await signOutUser(); } catch(e){ console.error(e); } });
