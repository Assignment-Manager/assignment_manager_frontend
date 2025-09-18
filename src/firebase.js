// src/firebase.js
import { initializeApp } from "firebase/app";
import { getMessaging, getToken, onMessage } from "firebase/messaging";

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  messagingSenderId: import.meta.env.VITE_FIREBASE_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

const vapidKey = import.meta.env.VITE_FIREBASE_VAPID_KEY;
const app = initializeApp(firebaseConfig);
const messaging = getMessaging(app);

export const requestAndSaveToken = async (onTokenSaved) => {
  try {
    const permission = await Notification.requestPermission();
    if (permission !== "granted") return null;
    const currentToken = await getToken(messaging, { vapidKey });
    if (currentToken) {
      await fetch(`http://localhost:5000/api/fcm/token`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
        body: JSON.stringify({ token: currentToken }),
      });
      if (onTokenSaved) onTokenSaved(currentToken);
    }
    return currentToken;
  } catch (err) {
    console.error("Error getting FCM token", err);
    return null;
  }
};

export const onMessageListener = (cb) => {
  return onMessage(messaging, (payload) => {
    cb(payload);
  });
};
