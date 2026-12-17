// Quản lý phiên đăng nhập (BKHNK-75) và kế hoạch cưới hiện tại của cặp đôi (BKHNK-88).
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { authService, planService } from '../services';
import { tokenStore } from '../services/http';
import type { Plan, User } from '../types';

interface AuthCtx {
  user: User | null;
  /** Kế hoạch cưới của cặp đôi; null = chưa tạo (hoặc là admin) */
  plan: Plan | null;
  /** false trong lúc đang kiểm tra token cũ khi mới mở trang */
  ready: boolean;
  setUser: (u: User | null) => void;
  setPlan: (p: Plan | null) => void;
  refreshPlan: () => Promise<void>;
  logout: () => Promise<void>;
}

const Ctx = createContext<AuthCtx>(null!);
export const useAuth = () => useContext(Ctx);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [plan, setPlan] = useState<Plan | null>(null);
  const [ready, setReady] = useState(false);

  const refreshPlan = useCallback(async () => {
    setPlan(await planService.get());
  }, []);

  // Khôi phục phiên đăng nhập khi tải lại trang
  useEffect(() => {
    (async () => {
      if (tokenStore.get()) {
        try {
          const u = await authService.me();
          setUser(u);
          if (u.role === 'couple') setPlan(await planService.get());
        } catch {
          tokenStore.clear();
        }
      }
      setReady(true);
    })();
  }, []);

  const logout = async () => {
    await authService.logout();
    setUser(null);
    setPlan(null);
  };

  return <Ctx.Provider value={{ user, plan, ready, setUser, setPlan, refreshPlan, logout }}>{children}</Ctx.Provider>;
}
