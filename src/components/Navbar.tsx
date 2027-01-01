"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTheme } from "next-themes";
import { useEffect, useState } from "react";
import {
  LayoutDashboard,
  PieChart,
  Repeat,
  Sun,
  Moon,
  IndianRupee,
  Download,
  RefreshCw,
  Eye,
  EyeOff,
} from "lucide-react";
import { usePwaInstall } from "./PwaManager";
import { usePrivacy } from "./PrivacyProvider";
import { useFinanceStore } from "./FinanceStoreProvider";

const NAV_ITEMS = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/analytics", label: "Analytics", icon: PieChart },
  { href: "/recurring", label: "Recurring", icon: Repeat },
];

export function Navbar() {
  const pathname = usePathname();
  const { resolvedTheme, setTheme } = useTheme();
  const { hideBalances, toggleHideBalances } = usePrivacy();
  const { reconnect } = useFinanceStore();
  const { canInstall, isInstalled, triggerInstall } = usePwaInstall();
  const [mounted, setMounted] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  function handleMobileRefresh() {
    setRefreshing(true);
    reconnect();
    setTimeout(() => setRefreshing(false), 700);
  }

  return (
    <header
      className="sticky top-0 z-40 border-b border-zinc-200/80 bg-white/85 backdrop-blur-md dark:border-zinc-800/80 dark:bg-zinc-950/85"
      style={{ paddingTop: "env(safe-area-inset-top)" }}
    >
      <div className="mx-auto flex h-14 sm:h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          draggable={false}
          onContextMenu={(e) => e.preventDefault()}
          className="flex items-center gap-2.5 group active:scale-95 transition-transform"
        >
          <div className="flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-sm shadow-indigo-500/25 pointer-events-none">
            <IndianRupee className="h-4 w-4 sm:h-5 sm:w-5" />
          </div>
          <div className="leading-tight pointer-events-none">
            <span className="text-base font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
              RupeeFlow
            </span>
            <span className="ml-1.5 rounded-md bg-indigo-100 px-1.5 py-0.5 text-[11px] font-semibold text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300">
              2027
            </span>
          </div>
        </Link>

        {/* Desktop Navigation (Mobile uses native bottom tab bar) */}
        <nav className="hidden md:flex items-center gap-1.5">
          {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
            const active = pathname === href;
            return (
              <Link
                key={href}
                href={href}
                draggable={false}
                onContextMenu={(e) => e.preventDefault()}
                className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                  active
                    ? "bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300"
                    : "text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-900 dark:hover:text-zinc-100"
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          {/* Compact Refresh button — ONLY shown in installed mobile app */}
          {mounted && isInstalled && (
            <button
              type="button"
              onClick={handleMobileRefresh}
              aria-label="Refresh data"
              title="Refresh data"
              className="flex md:hidden h-9 w-9 items-center justify-center rounded-lg border border-zinc-200 bg-zinc-50 text-zinc-700 transition-transform active:scale-95 hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800"
            >
              <RefreshCw
                className={`h-4 w-4 ${refreshing ? "animate-spin text-indigo-600 dark:text-indigo-400" : ""}`}
              />
            </button>
          )}

          {canInstall && (
            <button
              type="button"
              onClick={triggerInstall}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-2.5 py-1.5 text-xs font-semibold text-white shadow-xs transition-transform active:scale-95 hover:bg-indigo-700"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Install App</span>
            </button>
          )}

          {/* Privacy Eye Toggle — Hide/Show sensitive balances */}
          <button
            type="button"
            onClick={toggleHideBalances}
            aria-label={hideBalances ? "Show balances" : "Hide balances"}
            title={hideBalances ? "Show balances" : "Hide balances"}
            className={`flex h-9 w-9 items-center justify-center rounded-lg border transition-transform active:scale-95 ${
              hideBalances
                ? "border-indigo-300 bg-indigo-50 text-indigo-600 dark:border-indigo-500/40 dark:bg-indigo-500/15 dark:text-indigo-400"
                : "border-zinc-200 bg-zinc-50 text-zinc-700 hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800"
            }`}
          >
            {hideBalances ? (
              <EyeOff className="h-4 w-4" />
            ) : (
              <Eye className="h-4 w-4" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
            aria-label="Toggle theme"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-200 bg-zinc-50 text-zinc-700 transition-transform active:scale-95 hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800"
          >
            {mounted ? (
              resolvedTheme === "dark" ? (
                <Sun className="h-4 w-4 text-amber-400" />
              ) : (
                <Moon className="h-4 w-4 text-indigo-600" />
              )
            ) : (
              <div className="h-4 w-4" />
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
