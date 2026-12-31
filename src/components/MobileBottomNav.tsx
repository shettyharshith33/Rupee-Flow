"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LayoutDashboard, PieChart, Repeat, Plus } from "lucide-react";

export function MobileBottomNav() {
  const pathname = usePathname();
  const router = useRouter();

  function handleQuickLog() {
    if (pathname === "/") {
      const el = document.getElementById("log-form");
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "start" });
        const input = el.querySelector<HTMLInputElement>("input[type='text']");
        if (input) setTimeout(() => input.focus(), 350);
      }
    } else {
      router.push("/#log-form");
    }
  }

  return (
    <nav
      aria-label="Mobile navigation"
      className="fixed bottom-0 inset-x-0 z-40 border-t border-zinc-200/80 bg-white/90 backdrop-blur-lg md:hidden dark:border-zinc-800/80 dark:bg-zinc-950/90"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <div className="mx-auto grid h-16 max-w-md grid-cols-4 items-center px-2">
        <Link
          href="/"
          className={`flex flex-col items-center justify-center gap-0.5 py-1.5 text-[11px] font-medium transition-colors active:scale-95 ${
            pathname === "/"
              ? "text-indigo-600 dark:text-indigo-400"
              : "text-zinc-500 dark:text-zinc-400"
          }`}
        >
          <LayoutDashboard className="h-5 w-5" />
          <span>Home</span>
        </Link>

        <Link
          href="/analytics"
          className={`flex flex-col items-center justify-center gap-0.5 py-1.5 text-[11px] font-medium transition-colors active:scale-95 ${
            pathname === "/analytics"
              ? "text-indigo-600 dark:text-indigo-400"
              : "text-zinc-500 dark:text-zinc-400"
          }`}
        >
          <PieChart className="h-5 w-5" />
          <span>Analytics</span>
        </Link>

        <button
          type="button"
          onClick={handleQuickLog}
          className="flex flex-col items-center justify-center gap-0.5 py-1 active:scale-95"
        >
          <span className="flex h-10 w-10 -mt-3 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-500/30">
            <Plus className="h-5 w-5" />
          </span>
          <span className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400">
            Log ₹
          </span>
        </button>

        <Link
          href="/recurring"
          className={`flex flex-col items-center justify-center gap-0.5 py-1.5 text-[11px] font-medium transition-colors active:scale-95 ${
            pathname === "/recurring"
              ? "text-indigo-600 dark:text-indigo-400"
              : "text-zinc-500 dark:text-zinc-400"
          }`}
        >
          <Repeat className="h-5 w-5" />
          <span>Recurring</span>
        </Link>
      </div>
    </nav>
  );
}
