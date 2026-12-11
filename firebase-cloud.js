// Firebase cloud layer for ENSTP Memory (modular SDK via CDN).
// This file is a starter integration layer; connect it to the page UI after adding real config.
import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js';
import { getAuth, signInWithEmailAndPassword, signOut, onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js';
import { getFirestore, collection, addDoc, getDocs, deleteDoc, doc, query, orderBy, serverTimestamp } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js';
import { getStorage, ref, uploadBytes, getDownloadURL, deleteObject } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-storage.js';
import { firebaseConfig } from './firebase-config.js';

const missing = !firebaseConfig.apiKey || firebaseConfig.apiKey.includes('PASTE_') || firebaseConfig.projectId === 'YOUR_PROJECT_ID';
if (missing) console.warn('ENSTP Memory: أضيفي إعدادات Firebase في firebase-config.js أولاً.');

export const app = missing ? null : initializeApp(firebaseConfig);
export const auth = app ? getAuth(app) : null;
export const db = app ? getFirestore(app) : null;
export const storage = app ? getStorage(app) : null;

function ready() { if (!app) throw new Error('إعدادات Firebase غير مكتملة.'); }

// حساب الإدارة: أنشئيه من Firebase Authentication، ولا تضعي كلمة مروره داخل الموقع.
export async function adminLogin(email, password) { ready(); return signInWithEmailAndPassword(auth, email, password); }
export async function adminLogout() { ready(); return signOut(auth); }
export function watchAdmin(callback) { ready(); return onAuthStateChanged(auth, callback); }

// تعليقات الطلاب: تُقرأ للجميع، والكتابة والحذف يجب تقييدهما بقواعد Firestore المناسبة.
export async function addStudentComment({ firstName, lastName, message }) {
  ready();
  if (!firstName?.trim() || !lastName?.trim() || !message?.trim()) throw new Error('يرجى ملء جميع حقول التعليق.');
  return addDoc(collection(db, 'studentComments'), {
    firstName: firstName.trim(), lastName: lastName.trim(), message: message.trim(), createdAt: serverTimestamp()
  });
}
export async function getStudentComments() {
  ready();
  const q = query(collection(db, 'studentComments'), orderBy('createdAt', 'desc'));
  const snap = await getDocs(q);
  return snap.docs.map(d => ({ id: d.id, ...d.data() }));
}
export async function deleteStudentComment(id) {
  ready();
  if (!auth.currentUser) throw new Error('يجب تسجيل دخول الإدارة لحذف التعليقات.');
  return deleteDoc(doc(db, 'studentComments', id));
}

// رفع ملفات الصور والفيديو إلى Firebase Storage، وإرجاع رابط يمكن عرضه للزوار.
export async function uploadMedia(file, folder = 'media') {
  ready();
  if (!auth.currentUser) throw new Error('يجب تسجيل دخول الإدارة قبل رفع الملفات.');
  const safeName = `${Date.now()}-${file.name.replace(/[^\w.\-]/g, '_')}`;
  const fileRef = ref(storage, `${folder}/${safeName}`);
  await uploadBytes(fileRef, file);
  return { path: fileRef.fullPath, url: await getDownloadURL(fileRef) };
}
export async function removeMedia(path) {
  ready();
  if (!auth.currentUser) throw new Error('يجب تسجيل دخول الإدارة قبل حذف الملفات.');
  return deleteObject(ref(storage, path));
}
