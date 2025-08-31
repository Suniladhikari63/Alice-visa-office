// src/firebase/config.js
import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
// Optional: Only if you're using Firebase Analytics
//import { getAnalytics } from "firebase/analytics";

const firebaseConfig = {
  apiKey: "AIzaSyDzEdaoYtk6PuQVe8DCkOevrOuF4vnzi_k",
  authDomain: "visa-office-app.firebaseapp.com",
  projectId: "visa-office-app",
  storageBucket: "visa-office-app.appspot.com", // ✅ FIXED typo here
  messagingSenderId: "771212719303",
  appId: "1:771212719303:web:a8c75511ef2bbe5f4ebae2",
  measurementId: "G-V76QJK42CR"
};

const app = initializeApp(firebaseConfig);

// Optional: Only if you're tracking with Analytics
// const analytics = getAnalytics(app);

export const auth = getAuth(app);
export const db = getFirestore(app);

export default firebaseConfig;
