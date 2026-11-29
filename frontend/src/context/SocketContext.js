import React, { createContext, useContext, useEffect, useState } from "react";
import { io } from "socket.io-client";
import { useAuth } from "./AuthContext";
import API_BASE_URL from "../config/api";

const SocketContext = createContext(null);

export const SocketProvider = ({ children }) => {
  const { token } = useAuth();
  const [socket, setSocket]           = useState(null);
  const [liveNotifs, setLiveNotifs]   = useState([]);

  useEffect(() => {
    if (!token) return;

    const s = io(API_BASE_URL, {
      auth: { token },
      transports: ["websocket", "polling"],
      reconnectionAttempts: 5,
    });

    s.on("connect", () => console.log("🔌 Socket connected:", s.id));
    s.on("connect_error", (err) => console.warn("Socket error:", err.message));

    s.on("notification", (data) => {
      setLiveNotifs((prev) => [{ ...data, _id: Date.now().toString(), isRead: false }, ...prev]);
    });

    setSocket(s);
    return () => { s.disconnect(); setSocket(null); };
  }, [token]);

  return (
    <SocketContext.Provider value={{ socket, liveNotifs, setLiveNotifs }}>
      {children}
    </SocketContext.Provider>
  );
};

export const useSocket = () => useContext(SocketContext);

export default SocketContext;
