// src/contexts/AuthContext.js
import { createContext } from "react";

// Named export so other files can import { AuthContext }
export const AuthContext = createContext(null);

// Optional default for flexibility
export default AuthContext;
