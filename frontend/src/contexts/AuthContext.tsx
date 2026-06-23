// 인증 컨텍스트 - 사용자 상태 관리, 로그인/로그아웃, 마운트 시 검증
import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiClient, getToken, removeToken, setToken } from '@/api/client';

interface User {
  id: number;
  login_id: string;
  name: string;
  role: string;
}

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  login: (loginId: string, password: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchUser = useCallback(async () => {
    try {
      const res = await apiClient.get<User>('/auth/me');
      setUser(res.data);
    } catch {
      removeToken();
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (getToken()) {
      fetchUser();
    } else {
      setLoading(false);
    }
  }, [fetchUser]);

  const login = useCallback(async (loginId: string, password: string) => {
    const res = await apiClient.post<{ access_token: string; token_type: string }>(
      '/auth/login',
      { login_id: loginId, password },
    );
    setToken(res.data.access_token);
    await fetchUser();
  }, [fetchUser]);

  const logout = useCallback(() => {
    removeToken();
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}
