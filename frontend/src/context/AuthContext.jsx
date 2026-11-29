
import {
  createContext,
  useContext,
  useEffect,
  useState,
} from "react";

import api from "../services/api";

const AuthContext = createContext(null);

const TOKEN_KEY = "sarismart_token";

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Check existing login when the application opens
  useEffect(() => {
    let isMounted = true;

    async function checkLogin() {
      const token = sessionStorage.getItem(TOKEN_KEY);

      if (!token) {
        setLoading(false);
        return;
      }

      try {
        const response = await api.get("/auth/me");

        if (isMounted) {
          setUser(response.data.user);
        }

      } catch (error) {
        sessionStorage.removeItem(TOKEN_KEY);

        if (isMounted) {
          setUser(null);
        }

      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    checkLogin();

    return () => {
      isMounted = false;
    };
  }, []);

  // Login
  async function login(email, password) {
    const response = await api.post("/auth/login", {
      email,
      password,
    });

    sessionStorage.setItem(
      TOKEN_KEY,
      response.data.accessToken
    );

    setUser(response.data.user);

    return response.data.user;
  }

  // Register customer
  async function registerCustomer(userData) {
    const response = await api.post(
      "/auth/register",
      userData
    );

    return response.data;
  }

  // Logout
  function logout() {
    sessionStorage.removeItem(TOKEN_KEY);
    setUser(null);
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        logout,
        registerCustomer,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

// Custom hook for accessing authentication
export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error(
      "useAuth must be used inside AuthProvider"
    );
  }

  return context;
}
