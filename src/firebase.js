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

// src/firebase.js (replace requestAndSaveToken)
export const requestAndSaveToken = async (onTokenSaved) => {
  try {
    const permission = await Notification.requestPermission();
    if (permission !== "granted") return null;

    const currentToken = await getToken(messaging, { vapidKey });
    if (!currentToken) return null;

    const apiToken = localStorage.getItem("token");
    if (!apiToken) {
      localStorage.setItem("fcm_pending", currentToken);
      console.warn(
        "No auth token found in localStorage — not posting FCM token to backend."
      );
      // Optionally return token so caller may store it or queue the request
      return currentToken;
    }

    // const API_BASE = "https://assignmentmanager.duckdns.org";
    const API_BASE = "http://localhost:5000";
    const apiBaseNoSlash = API_BASE.replace(/\/+$/, "");

    const res = await fetch(`${apiBaseNoSlash}/api/fcm/token`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiToken}`,
      },
      body: JSON.stringify({ token: currentToken }),
    });

    const text = await res.text().catch(() => null);
    let data;
    try {
      data = text ? JSON.parse(text) : null;
    } catch {
      data = text;
    }


    if (!res.ok) {
      console.error("Failed to save FCM token to backend", res.status, data);
      return currentToken;
    }

    if (onTokenSaved) onTokenSaved(currentToken);
    return currentToken;
  } catch (err) {
    console.error("Error getting or saving FCM token", err);
    return null;
  }
};

export const onMessageListener = (cb) => {
  return onMessage(messaging, (payload) => {
    cb(payload);
  });
};
