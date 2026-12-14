// Import the functions you need from the SDKs you need
import { initializeApp } from 'firebase/app';
import { Auth, getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
    // PROTOTYPE-SETUP: Firebase API key redacted; repo is public and prototype makes no Firebase calls.
    apiKey: '',
    authDomain: 'peko-in.firebaseapp.com',
    projectId: 'peko-in',
    storageBucket: 'peko-in.firebasestorage.app',
    messagingSenderId: '247764454257',
    appId: '1:247764454257:web:dfebb7eae6b6974457c4d0',
    measurementId: 'G-R30G82463G',
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Firestore
export const firestore = getFirestore(app);
export const db = getFirestore(app);
// PROTOTYPE-SETUP: with the API key redacted, getAuth() throws auth/invalid-api-key while this module
// loads. It is imported eagerly (via the login hook), so that blanked the whole app before React could
// render. Firebase Auth is only used to sign in after a real login, which the prototype never does.
export const auth = firebaseConfig.apiKey ? getAuth(app) : (null as unknown as Auth);
