import React, { createContext, useContext, useState } from 'react';

export type SimpleRole = 'citizen' | 'emergency_responder' | 'supplier' | 'logistics_coordinator';

export interface SimpleSession {
  name: string;
  email: string;
  role: SimpleRole;
  signedInAt: string;
}

const SESSION_KEY = 'em_simple_session_v1';

interface SessionContextValue {
  session: SimpleSession | null;
  signIn: (name: string, email: string, role: SimpleRole) => void;
  signOut: () => void;
}

const SessionContext = createContext<SessionContextValue | undefined>(undefined);

function loadSession(): SimpleSession | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    return raw ? (JSON.parse(raw) as SimpleSession) : null;
  } catch {
    return null;
  }
}

export const SessionProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [session, setSession] = useState<SimpleSession | null>(loadSession);

  const signIn = (name: string, email: string, role: SimpleRole) => {
    const next: SimpleSession = {
      name: name.trim(),
      email: email.trim(),
      role,
      signedInAt: new Date().toISOString(),
    };
    setSession(next);
    try {
      localStorage.setItem(SESSION_KEY, JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
  };

  const signOut = () => {
    setSession(null);
    try {
      localStorage.removeItem(SESSION_KEY);
    } catch {
      // ignore
    }
  };

  return (
    <SessionContext.Provider value={{ session, signIn, signOut }}>
      {children}
    </SessionContext.Provider>
  );
};

export function useSession(): SessionContextValue {
  const ctx = useContext(SessionContext);
  if (!ctx) throw new Error('useSession must be used inside SessionProvider');
  return ctx;
}
