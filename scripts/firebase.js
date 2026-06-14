// scripts/firebase.js
// Initialize Firebase and provide a helper to listen to products in real time.
// Replace the firebaseConfig values with your project's credentials.
import { initializeApp } from 'https://www.gstatic.com/firebasejs/9.22.1/firebase-app.js';
import {
  getFirestore,
  collection,
  onSnapshot,
  query,
  where,
  orderBy,
  limit,
  doc,
  addDoc,
  updateDoc,
  deleteDoc,
  serverTimestamp
} from 'https://www.gstatic.com/firebasejs/9.22.1/firebase-firestore.js';
// Storage removed: images will be saved as base64 strings in Firestore documents
import {
  getAuth,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  onAuthStateChanged
} from 'https://www.gstatic.com/firebasejs/9.22.1/firebase-auth.js';

// TODO: replace with your Firebase project's config
const firebaseConfig = {
  apiKey: "AIzaSyCyDYC_fbl9VdHsBfD7P8snKUmRZDHDIaw",
  authDomain: "vga-dress-web.firebaseapp.com",
  projectId: "vga-dress-web",
  storageBucket: "vga-dress-web.firebasestorage.app",
  messagingSenderId: "1096098990137",
  appId: "1:1096098990137:web:47de87ac01a5fe9bb125e8",
  measurementId: "G-22YV5GZ0K3"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const auth = getAuth(app);

// Warn when firebaseConfig placeholders are still present
if (String(firebaseConfig.apiKey || '').includes('YOUR_') || String(firebaseConfig.projectId || '').includes('YOUR_')) {
  console.warn('[firebase] firebaseConfig contains placeholder values — replace with your project credentials');
}

export function listenProducts(filters = {}, onUpdate) {
  const cols = collection(db, 'dresses');
  const constraints = [];

  if (filters.category) constraints.push(where('category', '==', filters.category));
  if (filters.minPrice) constraints.push(where('price', '>=', Number(filters.minPrice)));
  if (filters.maxPrice) constraints.push(where('price', '<=', Number(filters.maxPrice)));
  if (filters.search) constraints.push(where('keywords', 'array-contains', filters.search.toLowerCase()));

  if (filters.sort === 'priceAsc') constraints.push(orderBy('price', 'asc'));
  else if (filters.sort === 'priceDesc') constraints.push(orderBy('price', 'desc'));
  else constraints.push(orderBy('createdAt', 'desc'));

  const q = query(cols, ...constraints, limit(500));

  return onSnapshot(q, (snapshot) => {
    const items = [];
    snapshot.forEach((d) => items.push({ id: d.id, ...d.data() }));
    onUpdate(items);
  }, (err) => {
    console.error('Firestore listener error', err);
    onUpdate([]);
  });
}

// --- Auth helpers ---
export function signIn(email, password){
  return signInWithEmailAndPassword(auth, String(email), String(password));
}

export function signOutUser(){
  return firebaseSignOut(auth);
}

export function onAuthState(cb){
  return onAuthStateChanged(auth, cb);
}

// NOTE: uploadImageFile removed. Caller should pass a base64 data URL string

export async function addProduct(data = {}, imageBase64) {
  const out = { ...data };
  if (imageBase64) {
    out.imageBase64 = imageBase64;
  }
  out.createdAt = serverTimestamp();
  const ref = await addDoc(collection(db, 'products'), out);
  return ref.id;
}

export async function updateProduct(id, data = {}, imageBase64) {
  const update = { ...data, updatedAt: serverTimestamp() };
  if (imageBase64) update.imageBase64 = imageBase64;
  await updateDoc(doc(db, 'products', id), update);
}

export async function deleteProduct(id) {
  await deleteDoc(doc(db, 'products', id));
}

export { db };
