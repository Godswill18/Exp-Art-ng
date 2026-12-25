import { create } from "zustand";
import { ApiError, getErrorMessage, setUnauthorizedHandler } from "@/lib/api";
import { authService } from "@/services/authService";

export interface AuthUser {
  id: string;
  email: string;
  name?: string;
  role?: string;
  permissions?: string[];
}

/**
 * unknown / checking – session not verified yet
 * authenticated      – backend confirmed a valid session
 * unauthenticated    – no session, expired, or role not permitted
 */
export type AuthStatus = "unknown" | "checking" | "authenticated" | "unauthenticated";

interface AuthResult {
  success: boolean;
  message: string;
}

interface AuthState {
  user: AuthUser | null;
  status: AuthStatus;
  loading: boolean;
  error: string | null;
  loginAdmin: (credentials: { email: string; password: string }) => Promise<AuthResult>;
  logoutAdmin: () => Promise<AuthResult>;
  checkSession: () => Promise<boolean>;
  expireSession: () => void;
}

function toUser(data: unknown): AuthUser | null {
  if (!data || typeof data !== "object") return null;
  const raw = data as Record<string, unknown>;
  const nested = (raw.data && typeof raw.data === "object" ? raw.data : raw) as Record<string, unknown>;
  if (typeof nested.email !== "string") return null;
  const id = nested._id ?? nested.id;
  return {
    id: typeof id === "string" ? id : "",
    email: nested.email,
    name: [nested.firstName, nested.lastName].filter((v) => typeof v === "string").join(" ") || undefined,
    role: typeof nested.role === "string" ? nested.role : undefined,
    permissions: Array.isArray(nested.permissions) ? nested.permissions.map(String) : [],
  };
}

/** Remove token data written by earlier versions of the old in-site admin. */
function clearLegacyAuthStorage() {
  try {
    window.localStorage.removeItem("auth-storage");
    window.sessionStorage.removeItem("token");
  } catch {
    /* storage unavailable */
  }
}

let sessionCheck: Promise<boolean> | null = null;

export const useAuthStore = create<AuthState>()((set, get) => ({
  user: null,
  status: "unknown",
  loading: false,
  error: null,

  loginAdmin: async (credentials) => {
    set({ loading: true, error: null });
    try {
      const user = toUser(await authService.login(credentials));
      if (!user) throw new ApiError("Unexpected response from the server.", 200, "unknown");
      if (!user.role) {
        await authService.logout().catch(() => undefined);
        throw new ApiError("This account has no role yet. Ask a Super Admin to give you access.", 403, "forbidden");
      }
      set({ user, status: "authenticated", loading: false });
      return { success: true, message: "Login successful" };
    } catch (error) {
      const message = getErrorMessage(error, "Login failed.");
      set({ error: message, loading: false });
      return { success: false, message };
    }
  },

  checkSession: () => {
    if (sessionCheck) return sessionCheck;
    set({ status: "checking", loading: true, error: null });
    sessionCheck = (async () => {
      try {
        const user = toUser(await authService.me());
        if (!user?.role) throw new ApiError("No active session.", 401, "unauthorized");
        set({ user, status: "authenticated", loading: false });
        return true;
      } catch (error) {
        const expected = error instanceof ApiError && error.kind === "unauthorized";
        set({
          user: null,
          status: "unauthenticated",
          loading: false,
          error: expected ? null : getErrorMessage(error),
        });
        return false;
      } finally {
        sessionCheck = null;
      }
    })();
    return sessionCheck;
  },

  logoutAdmin: async () => {
    set({ loading: true, error: null });
    let result: AuthResult = { success: true, message: "Logged out" };
    try {
      await authService.logout();
    } catch (error) {
      result = { success: false, message: getErrorMessage(error, "Logout failed on the server.") };
    }
    clearLegacyAuthStorage();
    set({ user: null, status: "unauthenticated", loading: false });
    return result;
  },

  expireSession: () => {
    if (get().status === "unauthenticated") return;
    set({ user: null, status: "unauthenticated", loading: false });
  },
}));

// Any 401 from an authenticated API call ends the session in the UI.
setUnauthorizedHandler(() => useAuthStore.getState().expireSession());
clearLegacyAuthStorage();

/** Hides what the signed-in person cannot use. The API enforces the same rules on every request. */
export const useCan = () => {
  const permissions = useAuthStore((s) => s.user?.permissions) ?? [];
  return (permission: string) => permissions.includes("*") || permissions.includes(permission);
};
