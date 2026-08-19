import React, { createContext, useContext, useEffect, useRef, useState, useCallback } from 'react';
import { UserSession } from '../../types/api';

export type AuthStatus =
  | 'BOOTSTRAPPING'
  | 'AUTHENTICATED'
  | 'UNAUTHENTICATED'
  | 'SERVER_UNAVAILABLE';

interface AuthContextType {
  user: UserSession | null;
  status: AuthStatus;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<UserSession>;
  logout: () => Promise<void>;
  checkSession: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const RETRY_DELAYS = [250, 600, 1200]; // ms backoff for transient errors

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserSession | null>(null);
  const [status, setStatus] = useState<AuthStatus>('BOOTSTRAPPING');
  const inFlightPromiseRef = useRef<Promise<void> | null>(null);

  const fetchSessionAttempt = async (): Promise<{ status: number; data?: UserSession; error?: any }> => {
    try {
      const res = await fetch('/api/v1/auth/me', {
        headers: { 'Cache-Control': 'no-cache' },
      });

      if (res.status === 200) {
        const json = await res.json();
        if (json.success && json.data) {
          return { status: 200, data: json.data };
        }
      }

      if (res.status === 401 || res.status === 403) {
        return { status: res.status };
      }

      // 5xx or server non-200 non-401 error
      return { status: res.status, error: `HTTP ${res.status}` };
    } catch (err) {
      return { status: 0, error: err };
    }
  };

  const checkSession = useCallback(async (): Promise<void> => {
    if (inFlightPromiseRef.current) {
      return inFlightPromiseRef.current;
    }

    const promise = (async () => {
      try {
        let attempt = 0;
        let result = await fetchSessionAttempt();

        while (result.status !== 200 && result.status !== 401 && result.status !== 403 && attempt < RETRY_DELAYS.length) {
          const delay = RETRY_DELAYS[attempt] + Math.floor(Math.random() * 100);
          await new Promise((resolve) => setTimeout(resolve, delay));
          attempt++;
          result = await fetchSessionAttempt();
        }

        if (result.status === 200 && result.data) {
          setUser(result.data);
          setStatus('AUTHENTICATED');
        } else if (result.status === 401 || result.status === 403) {
          setUser(null);
          setStatus('UNAUTHENTICATED');
        } else {
          // Network failure or 5xx persistence after retries
          // DO NOT LOGOUT USER OR DELETE COOKIE ON 5XX / NETWORK FAILURE!
          setStatus('SERVER_UNAVAILABLE');
        }
      } finally {
        inFlightPromiseRef.current = null;
      }
    })();

    inFlightPromiseRef.current = promise;
    return promise;
  }, []);

  useEffect(() => {
    checkSession();
  }, [checkSession]);

  const login = async (email: string, password: string): Promise<UserSession> => {
    setStatus('BOOTSTRAPPING');
    try {
      const res = await fetch('/api/v1/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });

      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.success) {
        if (res.status >= 500) {
          setStatus('SERVER_UNAVAILABLE');
        } else {
          setStatus('UNAUTHENTICATED');
        }
        throw new Error(json.error?.message || 'Đăng nhập thất bại.');
      }

      setUser(json.data);
      setStatus('AUTHENTICATED');
      return json.data;
    } catch (error) {
      if (status !== 'SERVER_UNAVAILABLE') {
        setStatus('UNAUTHENTICATED');
      }
      throw error;
    }
  };

  const logout = async () => {
    try {
      await fetch('/api/v1/auth/logout', { method: 'POST' });
    } catch (error) {
      console.error('Logout request failed:', error);
    } finally {
      setUser(null);
      setStatus('UNAUTHENTICATED');
      window.location.href = '/login';
    }
  };

  const isLoading = status === 'BOOTSTRAPPING';

  return (
    <AuthContext.Provider value={{ user, status, isLoading, login, logout, checkSession }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
