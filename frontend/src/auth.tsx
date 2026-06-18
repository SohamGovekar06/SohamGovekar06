import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import { Platform } from "react-native";
import * as Linking from "expo-linking";
import * as WebBrowser from "expo-web-browser";
import { api, setToken, getToken } from "./api";

export type User = {
  user_id: string;
  email: string;
  name: string;
  photo?: string | null;
  college?: string | null;
  branch?: string | null;
  grad_year?: number | null;
  bio?: string | null;
  linkedin?: string | null;
  github?: string | null;
  verified: boolean;
  is_admin: boolean;
  created_at: string;
};

type Ctx = {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, name: string) => Promise<void>;
  loginGoogle: () => Promise<void>;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
};

const AuthCtx = createContext<Ctx | null>(null);

export const useAuth = () => {
  const c = useContext(AuthCtx);
  if (!c) throw new Error("useAuth outside provider");
  return c;
};

async function processSessionId(sessionId: string) {
  // Get session data, then post to backend to mint a backend session
  const r = await fetch(
    "https://demobackend.emergentagent.com/auth/v1/env/oauth/session-data",
    { headers: { "X-Session-ID": sessionId } }
  );
  if (!r.ok) throw new Error("Failed to fetch session data");
  const data = await r.json();
  const sessionToken = data.session_token as string;
  if (!sessionToken) throw new Error("No session_token");
  const resp = await api<{ token: string; user: User }>("/auth/google", {
    method: "POST",
    auth: false,
    body: { session_token: sessionToken },
  });
  await setToken(resp.token);
  return resp.user;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    const t = await getToken();
    if (!t) {
      setUser(null);
      return;
    }
    try {
      const me = await api<User>("/auth/me");
      setUser(me);
    } catch {
      await setToken(null);
      setUser(null);
    }
  }, []);

  // Web: parse session_id from URL on mount
  useEffect(() => {
    (async () => {
      if (Platform.OS === "web") {
        try {
          const hash = globalThis.location?.hash || "";
          const search = globalThis.location?.search || "";
          const m =
            hash.match(/session_id=([^&]+)/) || search.match(/session_id=([^&]+)/);
          if (m) {
            try {
              const u = await processSessionId(m[1]);
              setUser(u);
              globalThis.history?.replaceState(null, "", globalThis.location?.pathname || "/");
            } catch (e) {
              console.warn("Google session error", e);
            }
          }
        } catch {}
      } else {
        // Cold start deep link
        try {
          const url = await Linking.getInitialURL();
          if (url) {
            const m = url.match(/session_id=([^&#]+)/);
            if (m) {
              try {
                const u = await processSessionId(m[1]);
                setUser(u);
              } catch (e) {
                console.warn("Google session error", e);
              }
            }
          }
        } catch {}
      }
      await refresh();
      setLoading(false);
    })();
  }, [refresh]);

  const login = async (email: string, password: string) => {
    const r = await api<{ token: string; user: User }>("/auth/login", {
      method: "POST",
      auth: false,
      body: { email, password },
    });
    await setToken(r.token);
    setUser(r.user);
  };

  const register = async (email: string, password: string, name: string) => {
    const r = await api<{ token: string; user: User }>("/auth/register", {
      method: "POST",
      auth: false,
      body: { email, password, name },
    });
    await setToken(r.token);
    setUser(r.user);
  };

  const loginGoogle = async () => {
    const redirectUrl =
      Platform.OS === "web"
        ? `${globalThis.location?.origin}/`
        : Linking.createURL("auth");
    const authUrl = `https://auth.emergentagent.com/?redirect=${encodeURIComponent(redirectUrl)}`;
    if (Platform.OS === "web") {
      globalThis.location.href = authUrl;
      return;
    }
    const result = await WebBrowser.openAuthSessionAsync(authUrl, redirectUrl);
    if (result.type === "success" && result.url) {
      const m = result.url.match(/session_id=([^&#]+)/);
      if (m) {
        const u = await processSessionId(m[1]);
        setUser(u);
      }
    }
  };

  const logout = async () => {
    try {
      await api("/auth/logout", { method: "POST" });
    } catch {}
    await setToken(null);
    setUser(null);
  };

  return (
    <AuthCtx.Provider value={{ user, loading, login, register, loginGoogle, logout, refresh }}>
      {children}
    </AuthCtx.Provider>
  );
}
