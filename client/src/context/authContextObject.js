import { createContext } from 'react';

// Kept in its own file so AuthContext.jsx only exports components (keeps Vite hot-reload working).
export const AuthContext = createContext(null);
