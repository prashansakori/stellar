"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import StatCard from "@/components/StatCard";
import TokenCard from "@/components/TokenCard";
import { useWallet } from "@/hooks/useWallet";
import { getRegisteredTokens, getTokenInfo, CONTRACT_ADDRESS } from "@/hooks/contract";
import { formatMarketCap } from "@/lib/utils";

export default function Dashboard() {
  const { address, isConnected, connect, isConnecting } = useWallet();
  const [tokens, setTokens] = useState<
    { address: string; name: string; symbol: string; decimals: number; total_supply: bigint }[]
  >([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchTokens() {
      try {
        if (!CONTRACT_ADDRESS) {
          setLoading(false);
          return;
        }
        const addrs = await getRegisteredTokens();
        const infos = await Promise.all(
          addrs.slice(0, 6).map(async (addr) => {
            const info = await getTokenInfo(addr);
            return info ? { address: addr, ...info } : null;
          })
        );
        setTokens(infos.filter(Boolean) as any[]);
      } catch {
        // Contract not deployed yet
      } finally {
        setLoading(false);
      }
    }
    fetchTokens();
  }, []);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Hero */}
      <section className="animate-fade-in">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-purple-700 via-purple-600 to-blue-600 px-6 py-16 text-white sm:px-12 sm:py-24">
          <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxnIGZpbGw9IiNmZmYiIGZpbGwtb3BhY2l0eT0iMC4wNSI+PGNpcmNsZSBjeD0iMzAiIGN5PSIzMCIgcj0iMiIvPjwvZz48L2c+PC9zdmc+')] opacity-50" />
          <div className="relative">
            <h1 className="max-w-2xl text-3xl font-bold tracking-tight sm:text-5xl">
              Token Analytics on Stellar
            </h1>
            <p className="mt-4 max-w-xl text-lg text-purple-100">
              Track, analyze, and discover tokens on the Stellar network. Real-time analytics, price
              charts, and on-chain data at your fingertips.
            </p>
            <div className="mt-8 flex flex-wrap gap-4">
              <Link
                href="/tokens"
                className="rounded-full bg-white px-6 py-3 text-sm font-semibold text-purple-700 shadow-lg transition-all hover:bg-purple-50"
              >
                Explore Tokens
              </Link>
              {!isConnected && (
                <button
                  onClick={connect}
                  disabled={isConnecting}
                  className="rounded-full border border-white/30 px-6 py-3 text-sm font-semibold text-white backdrop-blur-sm transition-all hover:bg-white/10 disabled:opacity-50"
                >
                  {isConnecting ? "Connecting..." : "Connect Wallet"}
                </button>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Total Tokens" value={tokens.length > 0 ? String(tokens.length) : "—"} icon={null} />
        <StatCard label="Network" value="Stellar Testnet" icon={null} />
        <StatCard label="Wallet" value={isConnected ? "Connected" : "Disconnected"} icon={null} />
        <StatCard label="Contract" value={CONTRACT_ADDRESS ? "Deployed" : "Awaiting Deploy"} icon={null} />
      </section>

      {/* Featured Tokens */}
      <section className="mt-12">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold text-zinc-900 dark:text-white">Tokens</h2>
          <Link
            href="/tokens"
            className="text-sm font-medium text-purple-600 hover:text-purple-500 dark:text-purple-400"
          >
            View all &rarr;
          </Link>
        </div>

        {!CONTRACT_ADDRESS ? (
          <div className="mt-6 rounded-2xl border border-dashed border-zinc-300 bg-zinc-50 px-6 py-12 text-center dark:border-zinc-700 dark:bg-zinc-900">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-purple-100 dark:bg-purple-950">
              <svg className="h-6 w-6 text-purple-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
            </div>
            <h3 className="mt-4 font-semibold text-zinc-900 dark:text-white">Waiting for Contract</h3>
            <p className="mt-2 text-sm text-zinc-500 dark:text-zinc-400">
              Deploy the TokenAnalytics smart contract and set{" "}
              <code className="rounded bg-zinc-200 px-1.5 py-0.5 text-xs dark:bg-zinc-800">
                NEXT_PUBLIC_CONTRACT_ADDRESS
              </code>{" "}
              to get started.
            </p>
          </div>
        ) : loading ? (
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-32 animate-pulse rounded-2xl bg-zinc-100 dark:bg-zinc-800"
              />
            ))}
          </div>
        ) : tokens.length > 0 ? (
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {tokens.map((t) => (
              <TokenCard
                key={t.address}
                address={t.address}
                name={t.name}
                symbol={t.symbol}
                decimals={t.decimals}
              />
            ))}
          </div>
        ) : (
          <div className="mt-6 rounded-2xl border border-dashed border-zinc-300 px-6 py-12 text-center dark:border-zinc-700">
            <p className="text-zinc-500 dark:text-zinc-400">No tokens registered yet.</p>
          </div>
        )}
      </section>

      {/* How It Works */}
      <section className="mt-16 mb-8">
        <h2 className="text-xl font-bold text-zinc-900 dark:text-white">How It Works</h2>
        <div className="mt-6 grid gap-6 sm:grid-cols-3">
          {[
            { step: "01", title: "Register Token", desc: "Register your Stellar token on the platform with its metadata and supply details." },
            { step: "02", title: "Submit Analytics", desc: "Submit price, volume, holders and market cap snapshots to keep data current." },
            { step: "03", title: "Track & Analyze", desc: "View historical charts, compare tokens, and analyze on-chain metrics." },
          ].map((item) => (
            <div key={item.step} className="rounded-2xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900">
              <span className="text-3xl font-bold text-purple-200 dark:text-purple-800">{item.step}</span>
              <h3 className="mt-2 font-semibold text-zinc-900 dark:text-white">{item.title}</h3>
              <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
