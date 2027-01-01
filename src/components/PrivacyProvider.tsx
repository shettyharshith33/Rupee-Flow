"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  type ReactNode,
} from "react";

interface PrivacyContextValue {
  hideBalances: boolean;
  toggleHideBalances: () => void;
  maskAmount: (formatted: string) => string;
}

const PrivacyContext = createContext<PrivacyContextValue>({
  hideBalances: false,
  toggleHideBalances: () => { },
  maskAmount: (v) => v,
});

const STORAGE_KEY = "rupeeflow-hide-balances";

export function PrivacyProvider({ children }: { children: ReactNode }) {
  const [hideBalances, setHideBalances] = useState(false);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved === "1") setHideBalances(true);
    } catch {
      // Ignore storage errors
    }
  }, []);

  const toggleHideBalances = useCallback(() => {
    setHideBalances((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(STORAGE_KEY, next ? "1" : "0");
      } catch {
        // Ignore
      }
      return next;
    });
  }, []);

  const maskAmount = useCallback(
    (formatted: string) => (hideBalances ? "₹•••••" : formatted),
    [hideBalances]
  );

  return (
    <PrivacyContext.Provider
      value={{ hideBalances, toggleHideBalances, maskAmount }}
    >
      {children}
    </PrivacyContext.Provider>
  );
}

export function usePrivacy() {
  return useContext(PrivacyContext);
}
