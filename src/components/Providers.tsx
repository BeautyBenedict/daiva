"use client";

import { ReactNode, useMemo } from "react";
import { ConnectionProvider, WalletProvider } from "@solana/wallet-adapter-react";
import { WalletModalProvider } from "@solana/wallet-adapter-react-ui";
import { PhantomWalletAdapter } from "@solana/wallet-adapter-phantom";
import { SolflareWalletAdapter } from "@solana/wallet-adapter-solflare";
import "@solana/wallet-adapter-react-ui/styles.css";
import { CLUSTER, RPC_URL } from "@/lib/config";

const FALLBACK_RPC = CLUSTER === "mainnet-beta" ? "https://api.mainnet-beta.solana.com" : "https://api.devnet.solana.com";

// If the main RPC link fails or refuses (rate limit, key problem, network blip), retry once on the public endpoint.
const resilientFetch: typeof fetch = async (input, init) => {
  try {
    const res = await fetch(input, init);
    if (res.status < 400 || RPC_URL === FALLBACK_RPC) return res;
  } catch (e) {
    if (RPC_URL === FALLBACK_RPC) throw e;
  }
  return fetch(FALLBACK_RPC, init);
};

export default function Providers({ children }: { children: ReactNode }) {
  const wallets = useMemo(() => [new PhantomWalletAdapter(), new SolflareWalletAdapter()], []);

  return (
    <ConnectionProvider endpoint={RPC_URL} config={{ commitment: "confirmed", fetch: resilientFetch }}>
      <WalletProvider wallets={wallets} autoConnect>
        <WalletModalProvider>{children}</WalletModalProvider>
      </WalletProvider>
    </ConnectionProvider>
  );
}
