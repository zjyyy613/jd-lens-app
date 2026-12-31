"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { createClient } from "@/lib/supabase/client";
import { getSupabaseConfig } from "@/lib/supabase/config";

type AuthStatus = "loading" | "guest" | "authenticated";
const AuthContext = createContext<AuthStatus>("loading");
const UserContext = createContext<string | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  // Undefined is the initial session check. Never use client identity to authorize a write.
  const [userId, setUserId] = useState<string | null | undefined>(
    () => getSupabaseConfig() ? undefined : null,
  );
  useEffect(() => {
    const supabase = createClient();
    if (!supabase) return;
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUserId(session?.user?.id || null);
    });
    return () => subscription.unsubscribe();
  }, []);
  const status = userId === undefined ? "loading" : userId ? "authenticated" : "guest";
  return <AuthContext.Provider value={status}>
    <UserContext.Provider value={userId ?? null}>{children}</UserContext.Provider>
  </AuthContext.Provider>;
}

export function useAuthStatus() { return useContext(AuthContext); }
export function useAuthUserId() { return useContext(UserContext); }
