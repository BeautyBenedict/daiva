"use client";

import { useMemo } from "react";
import { useAnchorWallet, useConnection } from "@solana/wallet-adapter-react";
import { AnchorProvider } from "@anchor-lang/core";
import { PmAmmClient } from "@pm-amm/sdk";
import { PROGRAM_ID, USDC_MINT } from "./config";

// Returns a read-only client until a wallet is connected, then a signing client.
export function usePmAmm() {
  const { connection } = useConnection();
  const wallet = useAnchorWallet();

  return useMemo(() => {
    if (!wallet) {
      return { client: PmAmmClient.readOnly(connection, PROGRAM_ID, USDC_MINT), wallet: undefined };
    }
    const provider = new AnchorProvider(connection, wallet, { commitment: "confirmed" });
    return { client: PmAmmClient.fromProvider(provider, PROGRAM_ID, USDC_MINT), wallet };
  }, [connection, wallet]);
}
