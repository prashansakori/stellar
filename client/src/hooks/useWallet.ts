"use client";

import { useState, useEffect, useCallback } from "react";
import {
  isConnected as freighterIsConnected,
  getAddress as freighterGetAddress,
  requestAccess as freighterRequestAccess,
  signTransaction as freighterSignTransaction,
} from "@stellar/freighter-api";

export interface WalletState {
  address: string | null;
  isConnected: boolean;
  isConnecting: boolean;
}

export function useWallet() {
  const [wallet, setWallet] = useState<WalletState>({
    address: null,
    isConnected: false,
    isConnecting: false,
  });

  const checkConnection = useCallback(async () => {
    try {
      const { isConnected } = await freighterIsConnected();
      if (isConnected) {
        const { address } = await freighterGetAddress();
        if (address) {
          setWallet({ address, isConnected: true, isConnecting: false });
          return;
        }
      }
      setWallet({ address: null, isConnected: false, isConnecting: false });
    } catch {
      setWallet({ address: null, isConnected: false, isConnecting: false });
    }
  }, []);

  useEffect(() => {
    checkConnection();
  }, [checkConnection]);

  const connect = useCallback(async () => {
    setWallet((prev) => ({ ...prev, isConnecting: true }));
    try {
      const { address } = await freighterRequestAccess();
      if (address) {
        setWallet({ address, isConnected: true, isConnecting: false });
      } else {
        setWallet({ address: null, isConnected: false, isConnecting: false });
      }
    } catch (err) {
      console.error("Wallet connection failed:", err);
      setWallet({ address: null, isConnected: false, isConnecting: false });
    }
  }, []);

  const disconnect = useCallback(() => {
    setWallet({ address: null, isConnected: false, isConnecting: false });
  }, []);

  const signTx = useCallback(
    async (xdr: string, networkPassphrase: string): Promise<string> => {
      const { signedTxXdr } = await freighterSignTransaction(xdr, {
        networkPassphrase,
      });
      return signedTxXdr;
    },
    []
  );

  return { ...wallet, connect, disconnect, signTx, checkConnection };
}
