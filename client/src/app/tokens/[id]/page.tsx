"use client";

import { useState, useEffect, useCallback } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import PriceChart from "@/components/PriceChart";
import StatCard from "@/components/StatCard";
import { useWallet } from "@/hooks/useWallet";
import {
  getTokenInfo,
  getTokenHistory,
  submitSnapshot,
  CONTRACT_ADDRESS,
  TokenInfo,
  Snapshot,
} from "@/hooks/contract";
import { truncateAddress, formatPrice, formatMarketCap, formatNumber } from "@/lib/utils";

export default function TokenDetailPage() {
  const params = useParams();
  const id = params?.id as string;
  const { address, isConnected, signTx } = useWallet();

  const [info, setInfo] = useState<TokenInfo | null>(null);
  const [history, setHistory] = useState<Snapshot[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [txHash, setTxHash] = useState<string | null>(null);

  // Form state for submitting snapshots
  const [form, setForm] = useState({
    price: "",
    volume24h: "",
    holders: "",
    marketCap: "",
  });

  const fetchData = useCallback(async () => {
    if (!id || !CONTRACT_ADDRESS) {
      setLoading(false);
      return;
    }
    try {
      const [tokenInfo, tokenHistory] = await Promise.all([
        getTokenInfo(id),
        getTokenHistory(id),
      ]);
      if (tokenInfo) setInfo(tokenInfo);
      setHistory(tokenHistory);
    } catch (err) {
      console.error("Failed to fetch token data:", err);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const latestSnapshot = history.length > 0 ? history[history.length - 1] : null;
  const decimals = info?.decimals ?? 7;

  const chartData = history.map((s) => ({
    timestamp: Number(s.timestamp),
    price: Number(s.price) / 10 ** decimals,
  }));

  const handleSubmit = async () => {
    if (!address || !id || !isConnected) return;
    setSubmitting(true);
    setTxHash(null);
    try {
      const hash = await submitSnapshot(
        id,
        BigInt(Math.round(parseFloat(form.price) * 10 ** decimals)),
        BigInt(Math.round(parseFloat(form.volume24h) * 10 ** decimals)),
        parseInt(form.holders),
        BigInt(Math.round(parseFloat(form.marketCap) * 10 ** decimals)),
        address,
        (xdr: string) => signTx(xdr, "Test SDF Network ; September 2015")
      );
      setTxHash(hash);
      setForm({ price: "", volume24h: "", holders: "", marketCap: "" });
      await fetchData();
    } catch (err) {
      console.error("Failed to submit snapshot:", err);
    } finally {
      setSubmitting(false);
    }
  };

  if (!CONTRACT_ADDRESS) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-16 text-center">
        <h2 className="text-xl font-semibold">Contract Not Deployed</h2>
        <p className="mt-2 text-zinc-500">Deploy the TokenAnalytics contract to view tokens.</p>
        <Link href="/tokens" className="mt-4 inline-block text-sm text-purple-600 hover:underline">
          &larr; Back to tokens
        </Link>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-8">
        <div className="h-8 w-48 animate-pulse rounded bg-zinc-200 dark:bg-zinc-800" />
        <div className="mt-6 h-64 animate-pulse rounded-2xl bg-zinc-100 dark:bg-zinc-800" />
      </div>
    );
  }

  if (!info) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-16 text-center">
        <h2 className="text-xl font-semibold">Token Not Found</h2>
        <p className="mt-2 text-zinc-500">This token is not registered on the platform.</p>
        <Link href="/tokens" className="mt-4 inline-block text-sm text-purple-600 hover:underline">
          &larr; Back to tokens
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Breadcrumb */}
      <div className="animate-fade-in">
        <Link
          href="/tokens"
          className="text-sm text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300"
        >
          &larr; Tokens
        </Link>
      </div>

      {/* Token Header */}
      <div className="mt-4 animate-fade-in-delay-1">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-purple-600 to-blue-500 text-xl font-bold text-white">
              {info.symbol.slice(0, 2).toUpperCase()}
            </div>
            <div>
              <h1 className="text-2xl font-bold text-zinc-900 dark:text-white">
                {info.name} <span className="font-normal text-zinc-400">({info.symbol})</span>
              </h1>
              <p className="mt-0.5 text-sm text-zinc-500 dark:text-zinc-400">
                {truncateAddress(id, 8)}
              </p>
            </div>
          </div>
          {isConnected && (
            <div className="flex items-center gap-2 rounded-full bg-green-50 px-4 py-1.5 text-sm text-green-700 dark:bg-green-950/50 dark:text-green-400">
              <span className="h-2 w-2 rounded-full bg-green-500" />
              Connected
            </div>
          )}
        </div>
      </div>

      {/* Stats */}
      <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
        <StatCard
          label="Price"
          value={latestSnapshot ? formatPrice(Number(latestSnapshot.price) / 10 ** decimals) : "—"}
        />
        <StatCard
          label="Market Cap"
          value={latestSnapshot ? formatMarketCap(Number(latestSnapshot.market_cap) / 10 ** decimals) : "—"}
        />
        <StatCard
          label="Holders"
          value={latestSnapshot ? formatNumber(latestSnapshot.holders) : "—"}
        />
        <StatCard
          label="Volume 24h"
          value={latestSnapshot ? formatPrice(Number(latestSnapshot.volume_24h) / 10 ** decimals) : "—"}
        />
      </div>

      {/* Chart */}
      <div className="mt-8 animate-fade-in-delay-2">
        <h2 className="mb-3 text-lg font-semibold text-zinc-900 dark:text-white">Price History</h2>
        <PriceChart data={chartData} />
      </div>

      {/* Submit Snapshot (only when wallet is connected) */}
      {isConnected && (
        <div className="mt-8 animate-fade-in">
          <h2 className="text-lg font-semibold text-zinc-900 dark:text-white">Submit Analytics</h2>
          <p className="mt-1 text-sm text-zinc-500">
            Submit a new analytics data point for this token.
          </p>

          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <input
              type="number"
              step="any"
              placeholder="Price (USD)"
              value={form.price}
              onChange={(e) => setForm({ ...form, price: e.target.value })}
              className="rounded-xl border border-zinc-200 bg-white px-4 py-2.5 text-sm outline-none focus:border-purple-400 focus:ring-2 focus:ring-purple-100 dark:border-zinc-800 dark:bg-zinc-900 dark:focus:border-purple-600"
            />
            <input
              type="number"
              step="any"
              placeholder="Volume 24h"
              value={form.volume24h}
              onChange={(e) => setForm({ ...form, volume24h: e.target.value })}
              className="rounded-xl border border-zinc-200 bg-white px-4 py-2.5 text-sm outline-none focus:border-purple-400 focus:ring-2 focus:ring-purple-100 dark:border-zinc-800 dark:bg-zinc-900 dark:focus:border-purple-600"
            />
            <input
              type="number"
              placeholder="Holders"
              value={form.holders}
              onChange={(e) => setForm({ ...form, holders: e.target.value })}
              className="rounded-xl border border-zinc-200 bg-white px-4 py-2.5 text-sm outline-none focus:border-purple-400 focus:ring-2 focus:ring-purple-100 dark:border-zinc-800 dark:bg-zinc-900 dark:focus:border-purple-600"
            />
            <input
              type="number"
              step="any"
              placeholder="Market Cap"
              value={form.marketCap}
              onChange={(e) => setForm({ ...form, marketCap: e.target.value })}
              className="rounded-xl border border-zinc-200 bg-white px-4 py-2.5 text-sm outline-none focus:border-purple-400 focus:ring-2 focus:ring-purple-100 dark:border-zinc-800 dark:bg-zinc-900 dark:focus:border-purple-600"
            />
          </div>

          <button
            onClick={handleSubmit}
            disabled={submitting || !form.price}
            className="mt-4 rounded-xl bg-gradient-to-r from-purple-600 to-blue-500 px-6 py-2.5 text-sm font-semibold text-white shadow-lg shadow-purple-500/25 transition-all hover:shadow-xl hover:shadow-purple-500/30 disabled:opacity-50"
          >
            {submitting ? "Submitting..." : "Submit Snapshot"}
          </button>

          {txHash && (
            <p className="mt-3 text-sm text-green-600 dark:text-green-400">
              Transaction submitted: {txHash.slice(0, 8)}...{txHash.slice(-4)}
            </p>
          )}
        </div>
      )}

      {/* Snapshot History Table */}
      <div className="mt-8">
        <h2 className="text-lg font-semibold text-zinc-900 dark:text-white">Snapshot History</h2>
        {history.length === 0 ? (
          <p className="mt-3 text-sm text-zinc-500">No snapshots yet.</p>
        ) : (
          <div className="mt-3 overflow-x-auto rounded-xl border border-zinc-200 dark:border-zinc-800">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-zinc-200 bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900">
                  <th className="px-4 py-3 font-medium text-zinc-500">Time</th>
                  <th className="px-4 py-3 font-medium text-zinc-500">Price</th>
                  <th className="px-4 py-3 font-medium text-zinc-500">Volume 24h</th>
                  <th className="px-4 py-3 font-medium text-zinc-500">Holders</th>
                  <th className="px-4 py-3 font-medium text-zinc-500">Market Cap</th>
                </tr>
              </thead>
              <tbody>
                {[...history].reverse().map((s, i) => (
                  <tr
                    key={i}
                    className="border-b border-zinc-100 transition-colors hover:bg-zinc-50 last:border-0 dark:border-zinc-800 dark:hover:bg-zinc-900"
                  >
                    <td className="px-4 py-3 text-zinc-600 dark:text-zinc-400">
                      {new Date(Number(s.timestamp) * 1000).toLocaleString()}
                    </td>
                    <td className="px-4 py-3 font-medium text-zinc-900 dark:text-white">
                      {formatPrice(Number(s.price) / 10 ** decimals)}
                    </td>
                    <td className="px-4 py-3 text-zinc-600 dark:text-zinc-400">
                      {formatPrice(Number(s.volume_24h) / 10 ** decimals)}
                    </td>
                    <td className="px-4 py-3 text-zinc-600 dark:text-zinc-400">
                      {formatNumber(s.holders)}
                    </td>
                    <td className="px-4 py-3 text-zinc-600 dark:text-zinc-400">
                      {formatMarketCap(Number(s.market_cap) / 10 ** decimals)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
