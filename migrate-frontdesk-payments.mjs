import { initializeApp } from 'firebase/app';
import { getFirestore, collection, getDocs, updateDoc, doc } from 'firebase/firestore';
import firebaseConfig from './src/firebase/config.js';

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

const snap = await getDocs(collection(db, 'payments'));
for (const docSnap of snap.docs) {
  const data = docSnap.data();
  // Update only if it's a language class payment and looks like it should be from the front desk
  if (data.type === 'Language Class' && (!data.section || data.section === 'Manager') && data.enteredBy === 'Manager') {
    await updateDoc(doc(db, 'payments', docSnap.id), {
      section: 'Front Desk',
      enteredBy: 'Front Desk'
    });
    console.log(`Updated payment: ${docSnap.id}`);
  }
}
console.log('Update complete!');
