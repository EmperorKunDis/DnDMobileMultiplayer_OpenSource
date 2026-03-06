import { useEffect } from "react";
import { useAuthStore } from "../stores/auth.store";

/**
 * Hook to restore authentication session on app start.
 * Returns loading state and authentication status.
 */
export function useAuth() {
  const { isLoading, isAuthenticated, user, restoreSession } = useAuthStore();

  useEffect(() => {
    restoreSession();
  }, []);

  return { isLoading, isAuthenticated, user };
}
