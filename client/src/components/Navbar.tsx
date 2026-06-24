"use client";

import { useState } from "react";
import Link from "next/link";
import { useWallet } from "@/hooks/useWallet";
import { truncateAddress } from "@/lib/utils";

export default function Navbar() {
  const { address, isConnected, isConnecting, connect, disconnect } = useWallet();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <nav className="sticky top-0 z-50 border-b border-zinc-200 bg-white/80 backdrop-blur-xl dark:border-zinc-800 dark:bg-zinc-950/80">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Logo */}
        <Link href="/" className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-purple-600 to-blue-500 text-sm font-bold text-white">
            TA
          </div>
          <span className="text-lg font-bold tracking-tight text-zinc-900 dark:text-white">
            Token<span className="text-purple-600">Analytics</span>
          </span>
        </Link>

        {/* Desktop Nav */}
        <div className="hidden items-center gap-8 md:flex">
          <Link
            href="/tokens"
            className="text-sm font-medium text-zinc-600 transition-colors hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white"
          >
            Tokens
          </Link>

          {/* Wallet Button */}
          {isConnected && address ? (
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2 rounded-full bg-green-50 px-4 py-1.5 text-sm font-medium text-green-700 dark:bg-green-950/50 dark:text-green-400">
                <span className="h-2 w-2 rounded-full bg-green-500" />
                {truncateAddress(address)}
              </div>
              <button
                onClick={disconnect}
                className="rounded-full px-4 py-1.5 text-sm font-medium text-zinc-600 transition-colors hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800"
              >
                Disconnect
              </button>
            </div>
          ) : (
            <button
              onClick={connect}
              disabled={isConnecting}
              className="rounded-full bg-gradient-to-r from-purple-600 to-blue-500 px-5 py-2 text-sm font-semibold text-white shadow-lg shadow-purple-500/25 transition-all hover:shadow-xl hover:shadow-purple-500/30 disabled:opacity-50"
            >
              {isConnecting ? "Connecting..." : "Connect Wallet"}
            </button>
          )}
        </div>

        {/* Mobile hamburger */}
        <button
          onClick={() => setMobileOpen(!mobileOpen)}
          className="p-2 text-zinc-600 md:hidden dark:text-zinc-400"
        >
          <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            {mobileOpen ? (
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            ) : (
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
            )}
          </svg>
        </button>
      </div>

      {/* Mobile menu */}
      {mobileOpen && (
        <div className="border-t border-zinc-200 bg-white px-4 pb-4 md:hidden dark:border-zinc-800 dark:bg-zinc-950">
          <div className="flex flex-col gap-3 pt-3">
            <Link
              href="/tokens"
              onClick={() => setMobileOpen(false)}
              className="text-sm font-medium text-zinc-600 dark:text-zinc-400"
            >
              Tokens
            </Link>
            {isConnected && address ? (
              <div className="flex flex-col gap-2">
                <span className="text-sm text-green-600 dark:text-green-400">
                  {truncateAddress(address)}
                </span>
                <button
                  onClick={() => { disconnect(); setMobileOpen(false); }}
                  className="text-sm text-zinc-600 dark:text-zinc-400"
                >
                  Disconnect
                </button>
              </div>
            ) : (
              <button
                onClick={() => { connect(); setMobileOpen(false); }}
                disabled={isConnecting}
                className="rounded-full bg-gradient-to-r from-purple-600 to-blue-500 px-5 py-2 text-sm font-semibold text-white"
              >
                {isConnecting ? "Connecting..." : "Connect Wallet"}
              </button>
            )}
          </div>
        </div>
      )}
    </nav>
  );
}
