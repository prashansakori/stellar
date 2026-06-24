"use client";

import { useState, useEffect } from "react";
import TokenCard from "@/components/TokenCard";
import { getRegisteredTokens, getTokenInfo, CONTRACT_ADDRESS } from "@/hooks/contract";

interface TokenDisplay {
  address: string;
  name: string;
  symbol: string;
  decimals: number;
  total_supply: bigint;
}

export default function TokensPage() {
  const [tokens, setTokens] = useState<TokenDisplay[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  useEffect(() => {
    async function fetchTokens() {
      try {
        if (!CONTRACT_ADDRESS) {
          setLoading(false);
          return;
        }
        const addrs = await getRegisteredTokens();
        const infos = await Promise.all(
          addrs.map(async (addr) => {
            const info = await getTokenInfo(addr);
            return info ? { address: addr, ...info } : null;
          })
        );
        setTokens(infos.filter(Boolean) as TokenDisplay[]);
      } catch {
        // Not deployed yet
      } finally {
        setLoading(false);
      }
    }
    fetchTokens();
  }, []);

  const filtered = tokens.filter(
    (t) =>
      t.name.toLowerCase().includes(search.toLowerCase()) ||
      t.symbol.toLowerCase().includes(search.toLowerCase()) ||
      t.address.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="animate-fade-in">
        <h1 className="text-2xl font-bold text-zinc-900 dark:text-white">Tokens</h1>
        <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
          Explore registered tokens on the Stellar network.
        </p>
      </div>

      {/* Search */}
      <div className="mt-6 animate-fade-in-delay-1">
        <div className="relative max-w-md">
          <svg
            className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
            />
          </svg>
          <input
            type="text"
            placeholder="Search by name, symbol, or address..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-xl border border-zinc-200 bg-white py-2.5 pl-10 pr-4 text-sm outline-none transition-all focus:border-purple-400 focus:ring-2 focus:ring-purple-100 dark:border-zinc-800 dark:bg-zinc-900 dark:focus:border-purple-600 dark:focus:ring-purple-900"
          />
        </div>
      </div>

      {/* Token Grid */}
      <div className="mt-6 animate-fade-in-delay-2">
        {!CONTRACT_ADDRESS ? (
          <div className="rounded-2xl border border-dashed border-zinc-300 px-6 py-16 text-center dark:border-zinc-700">
            <h3 className="font-semibold text-zinc-900 dark:text-white">Contract Not Deployed</h3>
            <p className="mt-2 text-sm text-zinc-500 dark:text-zinc-400">
              Deploy the TokenAnalytics contract and set{" "}
              <code className="rounded bg-zinc-200 px-1.5 py-0.5 text-xs dark:bg-zinc-800">
                NEXT_PUBLIC_CONTRACT_ADDRESS
              </code>
            </p>
          </div>
        ) : loading ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="h-32 animate-pulse rounded-2xl bg-zinc-100 dark:bg-zinc-800" />
            ))}
          </div>
        ) : filtered.length > 0 ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((t) => (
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
          <div className="rounded-2xl border border-dashed border-zinc-300 px-6 py-16 text-center dark:border-zinc-700">
            <p className="text-zinc-500 dark:text-zinc-400">
              {search ? "No tokens match your search." : "No tokens registered yet."}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
