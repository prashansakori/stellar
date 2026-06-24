"use client";

import {
  rpc,
  Contract,
  TransactionBuilder,
  nativeToScVal,
  scValToNative,
  Address,
  Keypair,
  Account,
  BASE_FEE,
  Networks,
  xdr,
} from "@stellar/stellar-sdk";

export const RPC_URL = "https://soroban-testnet.stellar.org";
export const NETWORK_PASSPHRASE = Networks.TESTNET;
export const CONTRACT_ADDRESS = process.env.NEXT_PUBLIC_CONTRACT_ADDRESS || "";

let rpcServer: rpc.Server | null = null;

function getServer(): rpc.Server {
  if (!rpcServer) {
    rpcServer = new rpc.Server(RPC_URL);
  }
  return rpcServer;
}

// ---- ScVal helpers ----
function toScVal(value: any, type?: string): xdr.ScVal {
  switch (type) {
    case "string":
      return nativeToScVal(value, { type: "string" });
    case "u32":
      return nativeToScVal(value, { type: "u32" });
    case "i128":
      return nativeToScVal(value, { type: "i128" });
    case "address":
      return new Address(value).toScVal();
    default:
      return nativeToScVal(value);
  }
}

function parseContractData(sv: any): any {
  try {
    return scValToNative(sv);
  } catch {
    return sv;
  }
}

// ---- Read (simulate) ----
export async function readContract(
  method: string,
  params: xdr.ScVal[],
  source?: string
): Promise<any> {
  if (!CONTRACT_ADDRESS) throw new Error("Contract address not configured");

  const contract = new Contract(CONTRACT_ADDRESS);
  const server = getServer();

  const sourceAccount = source
    ? await server.getAccount(source)
    : new Account(Keypair.random().publicKey(), "0");
  const tx = new TransactionBuilder(sourceAccount, {
    fee: BASE_FEE,
    networkPassphrase: NETWORK_PASSPHRASE,
  })
    .addOperation(contract.call(method, ...params))
    .setTimeout(30)
    .build();

  const sim = await server.simulateTransaction(tx);
  if ("error" in sim && sim.error) {
    throw new Error(`Simulation error: ${sim.error}`);
  }
  if (!("result" in sim) || !sim.result) return null;
  return parseContractData(sim.result.retval);
}

// ---- Write (requires signing) ----
export async function writeContract(
  method: string,
  params: xdr.ScVal[],
  source: string,
  signTx: (xdr: string) => Promise<string>
): Promise<string> {
  if (!CONTRACT_ADDRESS) throw new Error("Contract address not configured");

  const contract = new Contract(CONTRACT_ADDRESS);
  const server = getServer();
  const account = await server.getAccount(source);

  const tx = new TransactionBuilder(account, {
    fee: BASE_FEE,
    networkPassphrase: NETWORK_PASSPHRASE,
  })
    .addOperation(contract.call(method, ...params))
    .setTimeout(30)
    .build();

  const sim = await server.simulateTransaction(tx);
  if ("error" in sim && sim.error) {
    throw new Error(`Simulation error: ${sim.error}`);
  }

  const assembled = rpc.assembleTransaction(tx, sim as any) as any;
  const builtTx: any = assembled.build ? assembled.build() : assembled;

  // Sign with Freighter and submit the XDR
  const signedXdr = await signTx(builtTx.toXDR());
  const signedTx = TransactionBuilder.fromXDR(signedXdr, NETWORK_PASSPHRASE);
  const txResult = await server.sendTransaction(signedTx);
  return txResult.hash;
}

// ========== TokenAnalytics Contract Methods ==========

export interface TokenInfo {
  name: string;
  symbol: string;
  decimals: number;
  total_supply: bigint;
}

export interface Snapshot {
  timestamp: number;
  price: bigint;
  volume_24h: bigint;
  holders: number;
  market_cap: bigint;
}

// Register a token
export async function registerToken(
  tokenAddress: string,
  name: string,
  symbol: string,
  decimals: number,
  totalSupply: bigint,
  source: string,
  signTx: (xdr: string) => Promise<string>
): Promise<string> {
  return writeContract(
    "register",
    [
      toScVal(tokenAddress, "address"),
      toScVal(name, "string"),
      toScVal(symbol, "string"),
      toScVal(decimals, "u32"),
      toScVal(totalSupply, "i128"),
    ],
    source,
    signTx
  );
}

// Submit analytics snapshot
export async function submitSnapshot(
  tokenAddress: string,
  price: bigint,
  volume24h: bigint,
  holders: number,
  marketCap: bigint,
  source: string,
  signTx: (xdr: string) => Promise<string>
): Promise<string> {
  return writeContract(
    "snapshot",
    [
      toScVal(tokenAddress, "address"),
      toScVal(price, "i128"),
      toScVal(volume24h, "i128"),
      toScVal(holders, "u32"),
      toScVal(marketCap, "i128"),
    ],
    source,
    signTx
  );
}

// Get token info
export async function getTokenInfo(tokenAddress: string): Promise<TokenInfo | null> {
  try {
    const result = await readContract("info", [toScVal(tokenAddress, "address")]);
    if (!result) return null;
    return {
      name: result.name,
      symbol: result.symbol,
      decimals: Number(result.decimals),
      total_supply: BigInt(result.total_supply),
    };
  } catch {
    return null;
  }
}

// Get token analytics history
export async function getTokenHistory(tokenAddress: string): Promise<Snapshot[]> {
  try {
    const result = await readContract("history", [toScVal(tokenAddress, "address")]);
    if (!result || !Array.isArray(result)) return [];
    return result.map((s: any) => ({
      timestamp: Number(s.timestamp),
      price: BigInt(s.price),
      volume_24h: BigInt(s.volume_24h),
      holders: Number(s.holders),
      market_cap: BigInt(s.market_cap),
    }));
  } catch {
    return [];
  }
}

// Get all registered tokens
export async function getRegisteredTokens(): Promise<string[]> {
  try {
    const result = await readContract("tokens", []);
    if (!result || !Array.isArray(result)) return [];
    return result.map((t: any) => {
      if (typeof t === "object" && t !== null) {
        return t.address || t.contract || String(t);
      }
      return String(t);
    });
  } catch {
    return [];
  }
}
