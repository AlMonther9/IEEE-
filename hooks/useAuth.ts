import { useContext } from "react";
import { AuthContext, type AuthContextValue } from "@/providers/authProvider";

/**
 * Returns the current auth state and actions.
 * Throws a clear error when used outside `<AuthProvider>`.
 */
export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider.");
  }

  return context;
}
