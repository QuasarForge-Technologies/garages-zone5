import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { api } from "../services/api";

const TOKEN_KEY = "gnag-auth-token";
const USER_KEY = "gnag-auth-user";

const AuthContext = createContext(null);

function loadStoredUser() {
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => {
    try {
      return localStorage.getItem(TOKEN_KEY) || "";
    } catch {
      return "";
    }
  });
  const [user, setUser] = useState(loadStoredUser);
  const [isLoading, setIsLoading] = useState(() => Boolean(localStorage.getItem(TOKEN_KEY)));

  const persistSession = useCallback((newToken, newUser) => {
    setToken(newToken);
    setUser(newUser);
    try {
      localStorage.setItem(TOKEN_KEY, newToken);
      localStorage.setItem(USER_KEY, JSON.stringify(newUser));
    } catch {}
  }, []);

  const clearSession = useCallback(() => {
    setToken("");
    setUser(null);
    try {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
    } catch {}
  }, []);

  // Verify stored token on mount
  useEffect(() => {
    let active = true;
    if (!token) {
      setIsLoading(false);
      return;
    }

    api
      .getMe()
      .then((res) => {
        if (!active) return;
        if (res?.data) {
          setUser(res.data);
          try {
            localStorage.setItem(USER_KEY, JSON.stringify(res.data));
          } catch {}
        }
      })
      .catch(() => {
        if (!active) return;
        clearSession();
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Handle 401 expiration events from api.js
  useEffect(() => {
    const handleExpired = () => clearSession();
    window.addEventListener("gnag-auth-expired", handleExpired);
    return () => window.removeEventListener("gnag-auth-expired", handleExpired);
  }, [clearSession]);

  const login = useCallback(
    async (email, password) => {
      const res = await api.login(email, password);
      const { token: jwt, user: profile } = res?.data || {};
      if (!jwt || !profile) throw new Error("Invalid authentication response from server");
      persistSession(jwt, profile);
      return profile;
    },
    [persistSession]
  );

  const logout = useCallback(async () => {
    try {
      if (token) await api.logout();
    } catch {
      // Ignore network errors on logout
    } finally {
      clearSession();
    }
  }, [token, clearSession]);

  const value = useMemo(
    () => ({
      user,
      token,
      isAuthenticated: Boolean(token && user),
      isLoading,
      login,
      logout,
    }),
    [user, token, isLoading, login, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}

