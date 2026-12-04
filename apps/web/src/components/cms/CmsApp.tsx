"use client";

import { useCallback, useEffect, useState } from "react";
import { clearSession, loadSession } from "@/lib/cms";
import { CmsShell } from "./CmsShell";
import { LoginForm } from "./LoginForm";

export function CmsApp() {
  // undefined until sessionStorage has been read on the client.
  const [token, setToken] = useState<string | null | undefined>(undefined);

  useEffect(() => {
    setToken(loadSession());
  }, []);

  const signOut = useCallback(() => {
    clearSession();
    setToken(null);
  }, []);

  if (token === undefined) return <main className="min-h-screen" id="main" />;
  if (!token) return <LoginForm onSignedIn={() => setToken(loadSession())} />;
  return <CmsShell onSignOut={signOut} token={token} />;
}
