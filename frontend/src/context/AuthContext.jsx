import { createContext, useContext, useEffect, useState } from "react";
import api from "../api/client.js";
import { disconnectSocket } from "../socket.js";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        api.get("/auth/me")
            .then((response) => setUser(response.data.user))
            .catch((requestError) => {
                if (requestError.response?.status === 401) {
                    localStorage.removeItem("token");
                } else {
                    setError("Unable to connect to PulseWorks. Check that the API is running.");
                }
            })
            .finally(() => setLoading(false));
    }, []);

    const login = async (credentials) => {
        const response = await api.post("/auth/login", credentials);
        localStorage.setItem("token", response.data.token);
        setUser(response.data.user);
        setError("");
    };

    const register = async (details) => {
        const response = await api.post("/auth/signup", details);
        localStorage.setItem("token", response.data.token);
        setUser(response.data.user);
        setError("");
    };

    const logout = async () => {
        await api.post("/auth/logout");
        disconnectSocket();
        localStorage.removeItem("token");
        setUser(null);
    };

    return (
        <AuthContext.Provider value={{ user, loading, error, login, register, logout }}>
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error("useAuth must be used inside AuthProvider.");
    }
    return context;
};
