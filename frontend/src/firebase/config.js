import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';

const firebaseConfig = {
  apiKey: 'AIzaSyD6zDOsAt1DHoLI9CwPw6xw-IHblSO7xlM',
  authDomain: 'smart-vehicle-predictor.firebaseapp.com',
  projectId: 'smart-vehicle-predictor',
  storageBucket: 'smart-vehicle-predictor.firebasestorage.app',
  messagingSenderId: '721815617567',
  appId: '1:721815617567:web:ec95ae486e9c8a2a52552a',
  measurementId: 'G-PSQDXC05ZC',
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);
