"use client";

import Link from "next/link";
import { truncateAddress, formatPrice, formatMarketCap } from "@/lib/utils";

interface TokenCardProps {
  address: string;
  name: string;
  symbol: string;
  price?: bigint;
  marketCap?: bigint;
  holders?: number;
  volume24h?: bigint;
  decimals?: number;
}

export default function TokenCard({
  address,
  name,
  symbol,
  price,
  marketCap,
  holders,
  decimals = 7,
}: TokenCardProps) {
  const priceNum = price ? Number(price) / 10 ** decimals : 0;
  const capNum = marketCap ? Number(marketCap) / 10 ** decimals : 0;

  return (
    <Link href={`/tokens/${address}`}>
      <div className="group cursor-pointer rounded-2xl border border-zinc-200 bg-white p-5 transition-all hover:border-purple-200 hover:shadow-lg hover:shadow-purple-500/5 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-purple-800">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-purple-600 to-blue-500 text-sm font-bold text-white">
              {symbol.slice(0, 2).toUpperCase()}
            </div>
            <div>
              <h3 className="font-semibold text-zinc-900 dark:text-white">{name}</h3>
              <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                {symbol} &middot; {truncateAddress(address, 4)}
              </p>
            </div>
          </div>
          <div className="text-right">
            <p className="font-semibold text-zinc-900 dark:text-white">{formatPrice(priceNum)}</p>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">{formatMarketCap(capNum)}</p>
          </div>
        </div>

        {holders !== undefined && (
          <div className="mt-4 flex items-center gap-4 border-t border-zinc-100 pt-3 text-xs text-zinc-500 dark:border-zinc-800 dark:text-zinc-400">
            <span>{holders.toLocaleString()} holders</span>
            <span className="ml-auto opacity-0 transition-opacity group-hover:opacity-100">
              View details &rarr;
            </span>
          </div>
        )}
      </div>
    </Link>
  );
}
