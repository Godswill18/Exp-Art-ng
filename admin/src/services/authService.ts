import { apiRequest } from "@/lib/api";

const quiet = { suppressUnauthorizedHandler: true };
export const authService = {
  login: (credentials: { email: string; password: string }) => apiRequest<unknown>("/api/v1/auth/login", { method: "POST", json: credentials, ...quiet }),
  me: () => apiRequest<unknown>("/api/v1/auth/me", quiet),
  logout: () => apiRequest("/api/v1/auth/logout", { method: "POST", ...quiet }),
  changePassword: (body: { currentPassword: string; newPassword: string }) => apiRequest("/api/v1/auth/change-password", { method: "POST", json: body }),
};
