import { getAuth } from "firebase/auth";
import { app } from "./firebase";

// Lazy Auth module — imported only by admin/auth routes so public pages never load auth/iframe.js
export const auth = getAuth(app);
