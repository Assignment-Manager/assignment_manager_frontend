import { useEffect } from "react";
import { requestAndSaveToken, onMessageListener } from "../firebase"; // adjust path

// Custom hook to request FCM token and listen for messages
export const useFCM = () => {
  useEffect(() => {
    // request token
    requestAndSaveToken((token) => {
      console.log("FCM token saved:", token);
    });

    // listen for foreground messages
    const unsubscribe = onMessageListener((payload) => {
      console.log("Foreground FCM message:", payload);
    });

    return () => {
      unsubscribe && unsubscribe();
    };
  }, []);
};
