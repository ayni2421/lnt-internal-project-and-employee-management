import React, { createContext, useContext, useState, useCallback } from "react";

const AuthContext = createContext(null);

const readStored = () => {
  try {
    const user  = JSON.parse(localStorage.getItem("authUser")  || "null");
    const token = localStorage.getItem("authToken") || null;
    return { user, token };
  } catch {
    return { user: null, token: null };
  }
};

export const AuthProvider = ({ children }) => {
  const initial = readStored();
  const [user,  setUser]  = useState(initial.user);
  const [token, setToken] = useState(initial.token);

  const login = useCallback((userData, jwtToken) => {
    setUser(userData);
    setToken(jwtToken);
    localStorage.setItem("authUser",  JSON.stringify(userData));
    localStorage.setItem("authToken", jwtToken);
  }, []);

  const logout = useCallback(() => {
    setUser(null);
    setToken(null);
    localStorage.removeItem("authUser");
    localStorage.removeItem("authToken");
  }, []);

  const updateUser = useCallback((updated) => {
    setUser(updated);
    localStorage.setItem("authUser", JSON.stringify(updated));
  }, []);

  return (
    <AuthContext.Provider value={{ user, token, login, logout, updateUser }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
};

export default AuthContext;
