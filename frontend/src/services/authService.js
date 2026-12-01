import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
} from 'firebase/auth';
import { doc, setDoc } from 'firebase/firestore';
import { auth, db } from '../firebase/config';

export async function registerUser({ name, email, password }) {
  const userCredential = await createUserWithEmailAndPassword(auth, email, password);
  const user = userCredential.user;

  if (name) {
    await updateProfile(user, { displayName: name });
  }

  await setDoc(doc(db, 'users', user.uid), {
    uid: user.uid,
    name: name || '',
    email: user.email,
    createdAt: new Date().toISOString(),
  });

  return user;
}

export async function loginUser({ email, password }) {
  const userCredential = await signInWithEmailAndPassword(auth, email, password);
  return userCredential.user;
}

export async function logoutUser() {
  await signOut(auth);
}
