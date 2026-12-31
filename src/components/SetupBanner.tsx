"use client";

import { Database, RefreshCw } from "lucide-react";

export function SetupBanner({ onRetry }: { onRetry?: () => void }) {
  return (
    <div className="mx-auto my-8 max-w-2xl rounded-2xl border border-amber-200 bg-amber-50/80 p-6 shadow-sm dark:border-amber-500/30 dark:bg-amber-950/30">
      <div className="flex items-start gap-4">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300">
          <Database className="h-5 w-5" />
        </div>
        <div className="space-y-3">
          <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">
            Connect MongoDB Atlas to start tracking
          </h2>
          <p className="text-sm text-zinc-700 dark:text-zinc-300">
            Your <code className="rounded bg-black/5 px-1.5 py-0.5 font-mono text-xs dark:bg-white/10">MONGODB_URI</code>{" "}
            environment variable isn&apos;t set yet. Follow these quick steps:
          </p>
          <ol className="list-decimal space-y-1.5 pl-5 text-sm text-zinc-700 dark:text-zinc-300">
            <li>
              Create a free <strong>M0 Sandbox</strong> cluster on{" "}
              <a
                href="https://www.mongodb.com/cloud/atlas/register"
                target="_blank"
                rel="noreferrer"
                className="font-medium text-indigo-600 underline dark:text-indigo-400"
              >
                MongoDB Atlas
              </a>
              .
            </li>
            <li>
              Create a database user, allow your IP in <strong>Network Access</strong>, and copy the{" "}
              <strong>Drivers (Node.js)</strong> connection string.
            </li>
            <li>
              Create a <code className="rounded bg-black/5 px-1.5 py-0.5 font-mono text-xs dark:bg-white/10">.env.local</code>{" "}
              file in the project root with:
              <pre className="mt-1.5 overflow-x-auto rounded-lg bg-zinc-900 p-2.5 font-mono text-xs text-emerald-300">
                MONGODB_URI=mongodb+srv://username:password@cluster0.xxxxx.mongodb.net/rupeeflow2027?retryWrites=true&w=majority
              </pre>
            </li>
            <li>Restart <code className="rounded bg-black/5 px-1.5 py-0.5 font-mono text-xs dark:bg-white/10">npm run dev</code> and click Retry below.</li>
          </ol>
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-indigo-700"
            >
              <RefreshCw className="h-4 w-4" />
              Retry Connection
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
