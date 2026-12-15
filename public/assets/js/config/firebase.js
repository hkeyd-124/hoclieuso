import { initializeApp, getApps } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";
const firebaseConfig={apiKey:"AIzaSyAnG7JCqvV8glRo9vqaeakInc0KhahTc-A",authDomain:"hoclieuso-25952.firebaseapp.com",projectId:"hoclieuso-25952",appId:"1:172787768422:web:af5c40bf2e58a53a10e1a7"};
export const isFirebaseConfigured=Object.values(firebaseConfig).every(value=>typeof value==="string"&&value.length>0&&!value.startsWith("YOUR_"));
export const app=getApps().length?getApps()[0]:initializeApp(firebaseConfig);
export const auth=getAuth(app);
export const db=getFirestore(app);
