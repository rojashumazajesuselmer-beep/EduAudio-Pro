import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyAj_d4p7r3UGE9hiioso3z0nxqVNPci6ng",
  authDomain: "eduaudio-a4ced.firebaseapp.com",
  projectId: "eduaudio-a4ced",
  storageBucket: "eduaudio-a4ced.firebasestorage.app",
  messagingSenderId: "1033399347512",
  appId: "1:1033399347512:web:a6572ff0629d0517fab9cd"
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
