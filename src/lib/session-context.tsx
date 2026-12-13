import { createContext, useContext } from "react";
import type { User } from "./api/types";

export type SessionValue = {
  me: User;
  refreshMe: () => void;
  signOut: () => void;
};

export const SessionContext = createContext<SessionValue | null>(null);

export function useSession() {
  const session = useContext(SessionContext);
  if (!session) throw new Error("لا توجد جلسة نشطة.");
  return session;
}

export function useMe() {
  return useSession().me;
}
