// src/firebase.js
import { initializeApp } from "firebase/app";
import { getMessaging, getToken, onMessage } from "firebase/messaging";

const firebaseConfig = {
  apiKey:
    import.meta.env.VITE_FIREBASE_API_KEY ||
    "AIzaSyD46eTFPIlPcIO5HtTkQIwMKOLcPeb3HyA",
  authDomain:
    import.meta.env.VITE_FIREBASE_AUTH_DOMAIN ||
    "inzaar-backend-22082.firebaseapp.com",
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || "inzaar-backend-22082",
  messagingSenderId: import.meta.env.VITE_FIREBASE_SENDER_ID || "616913079346",
  appId:
    import.meta.env.VITE_FIREBASE_APP_ID ||
    "1:616913079346:web:bb1a3b6aec21ff8674c02b",
};

const vapidKey =
  import.meta.env.VITE_FIREBASE_VAPID_KEY ||
  "BAB6J0xu0nOIrmCP93iZX2BfR4ijkmd9uoxgtz4C7mKpvpN_GHi6L8b5J5ATqiw-a-qTZPTwfW7edy8gYwCwT3k";
const app = initializeApp(firebaseConfig);
const messaging = getMessaging(app);

export const requestAndSaveToken = async (onTokenSaved) => {
  try {
    const permission = await Notification.requestPermission();
    if (permission !== "granted") return null;
    const currentToken = await getToken(messaging, { vapidKey });
    const API_BASE = "https://assignmentmanager.duckdns.org";
    // const API_BASE = "http://localhost:5000";

    const apiBaseNoSlash = API_BASE.replace(/\/+$/, "");
    if (currentToken) {
      await fetch(`${apiBaseNoSlash}/api/fcm/token`, {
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
