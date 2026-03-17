import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

const BASE_URL = process.env.EXPO_PUBLIC_DOMAIN
  ? `https://${process.env.EXPO_PUBLIC_DOMAIN}/api`
  : "/api";

async function getToken(): Promise<string | null> {
  if (Platform.OS === "web") return localStorage.getItem("together_token");
  return SecureStore.getItemAsync("together_token");
}

async function request<T>(method: string, path: string, body?: any, token?: string): Promise<T> {
  const authToken = token ?? (await getToken());
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (authToken) headers["Authorization"] = `Bearer ${authToken}`;
  const res = await fetch(`${BASE_URL}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Request failed");
  return data;
}

export const api = {
  get: <T>(path: string, token?: string) => request<T>("GET", path, undefined, token),
  post: <T>(path: string, body?: any, token?: string) => request<T>("POST", path, body, token),
  put: <T>(path: string, body?: any, token?: string) => request<T>("PUT", path, body, token),
  delete: <T>(path: string, token?: string) => request<T>("DELETE", path, undefined, token),
};
