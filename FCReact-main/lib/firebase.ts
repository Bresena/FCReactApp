import AsyncStorage from '@react-native-async-storage/async-storage';
import { getApps, initializeApp } from 'firebase/app';
import { getAuth, getReactNativePersistence, initializeAuth, type Auth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';
import { Platform } from 'react-native';

const firebaseConfig = {
  apiKey: 'AIzaSyAuepOpeIvnVsor9KzgBfIK_Fbm5tKSa0E',
  authDomain: 'fcreact-d2659.firebaseapp.com',
  projectId: 'fcreact-d2659',
  storageBucket: 'fcreact-d2659.firebasestorage.app',
  messagingSenderId: '385666250541',
  appId: '1:385666250541:web:a349923733f012118cc5a4',
  measurementId: 'G-JDZ9YCVDFC',
};

const app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);

let auth: Auth;

if (Platform.OS === 'web') {
  auth = getAuth(app);
} else {
  try {
    auth = initializeAuth(app, {
      persistence: getReactNativePersistence(AsyncStorage),
    });
  } catch (error) {
    auth = getAuth(app);
  }
}

const db = getFirestore(app);
const storage = getStorage(app);

export { app, auth, db, storage };

