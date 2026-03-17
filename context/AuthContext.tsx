import React, { createContext, useContext, useState, useEffect, ReactNode } from "react";
import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

export type UserRole = "participant" | "admin";

export interface AppUser {
  id: string;
  fullName: string;
  email: string | null;
  phoneNumber: string | null;
  authProvider: string;
  role: UserRole;
  notificationsEnabled: boolean;
  createdAt: string;
}

interface AuthState {
  user: AppUser | null;
  token: string | null;
  isLoading: boolean;
  isAuthenticated: boolean;
}

interface AuthContextValue extends AuthState {
  signIn: (token: string, user: AppUser) => Promise<void>;
  signOut: () => Promise<void>;
  updateUser: (user: AppUser) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const TOKEN_KEY = "together_token";
const USER_KEY = "together_user";

async function storeSecure(key: string, value: string) {
  if (Platform.OS === "web") {
    localStorage.setItem(key, value);
  } else {
    await SecureStore.setItemAsync(key, value);
  }
}

async function getSecure(key: string): Promise<string | null> {
  if (Platform.OS === "web") {
    return localStorage.getItem(key);
  }
  return SecureStore.getItemAsync(key);
}

async function deleteSecure(key: string) {
  if (Platform.OS === "web") {
    localStorage.removeItem(key);
  } else {
    await SecureStore.deleteItemAsync(key);
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({
    user: null,
    token: null,
    isLoading: true,
    isAuthenticated: false,
  });

  useEffect(() => {
    loadStoredAuth();
  }, []);

  async function loadStoredAuth() {
    try {
      const token = await getSecure(TOKEN_KEY);
      const userStr = await getSecure(USER_KEY);
      if (token && userStr) {
        const user = JSON.parse(userStr);
        setState({ user, token, isLoading: false, isAuthenticated: true });
      } else {
        setState(s => ({ ...s, isLoading: false }));
      }
    } catch {
      setState(s => ({ ...s, isLoading: false }));
    }
  }

  async function signIn(token: string, user: AppUser) {
    await storeSecure(TOKEN_KEY, token);
    await storeSecure(USER_KEY, JSON.stringify(user));
    setState({ user, token, isLoading: false, isAuthenticated: true });
  }

  async function signOut() {
    await deleteSecure(TOKEN_KEY);
    await deleteSecure(USER_KEY);
    setState({ user: null, token: null, isLoading: false, isAuthenticated: false });
  }

  function updateUser(user: AppUser) {
    storeSecure(USER_KEY, JSON.stringify(user));
    setState(s => ({ ...s, user }));
  }

  return (
    <AuthContext.Provider value={{ ...state, signIn, signOut, updateUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
