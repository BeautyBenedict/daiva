"use client";

import { ReactNode, useEffect, useMemo, useState } from "react";
import { ConnectionProvider, WalletProvider, useConnection } from "@solana/wallet-adapter-react";
import { WalletModalProvider } from "@solana/wallet-adapter-react-ui";
import { PhantomWalletAdapter } from "@solana/wallet-adapter-phantom";
import { SolflareWalletAdapter } from "@solana/wallet-adapter-solflare";
import "@solana/wallet-adapter-react-ui/styles.css";
import { CLUSTER, RPC_URL } from "@/lib/config";

const FALLBACK_RPC = CLUSTER === "mainnet-beta" ? "https://api.mainnet-beta.solana.com" : "https://api.devnet.solana.com";

// Genesis hashes identify the network an RPC link really points to.
const GENESIS = CLUSTER === "mainnet-beta" ? "5eykt4UsFv8P8NJdTREpY1vzqKqZKvdpKuc147dw2N9d" : "EtWTRABZaYq6iMfeYKouRu166VU2xqa1wcaWoxPkrZBG";

// Calls that must all hit the same node (blockhash, simulate, send, confirm) never fall back,
// because a blockhash from one node is unknown to another.
const PINNED = /getLatestBlockhash|getRecentBlockhash|isBlockhashValid|getBlockHeight|simulateTransaction|sendTransaction|getSignatureStatuses|getSignatureStatus/;

// If the main RPC link fails or refuses (rate limit, key problem, network blip), retry read calls once on the public endpoint.
const resilientFetch: typeof fetch = async (input, init) => {
  const body = typeof init?.body === "string" ? init.body : "";
  const pinned = PINNED.test(body);
  try {
    const res = await fetch(input, init);
    if (res.status < 400 || RPC_URL === FALLBACK_RPC || pinned) return res;
  } catch (e) {
    if (RPC_URL === FALLBACK_RPC || pinned) throw e;
  }
  return fetch(FALLBACK_RPC, init);
};

// Shows a clear banner if the RPC link points at the wrong network.
function ClusterGuard() {
  const { connection } = useConnection();
  const [bad, setBad] = useState(false);
  useEffect(() => {
    connection.getGenesisHash().then((h) => setBad(h !== GENESIS)).catch(() => {});
  }, [connection]);
  if (!bad) return null;
  return (
    <div style={{ background: "#b3261e", color: "#fff", padding: "10px 16px", textAlign: "center", fontSize: 14 }}>
      The RPC link for this site points to the wrong network. Check NEXT_PUBLIC_RPC_URL in Vercel.
    </div>
  );
}

export default function Providers({ children }: { children: ReactNode }) {
  const wallets = useMemo(() => [new PhantomWalletAdapter(), new SolflareWalletAdapter()], []);

  return (
    <ConnectionProvider endpoint={RPC_URL} config={{ commitment: "confirmed", fetch: resilientFetch }}>
      <WalletProvider wallets={wallets} autoConnect>
        <WalletModalProvider>
          <ClusterGuard />
          {children}
        </WalletModalProvider>
      </WalletProvider>
    </ConnectionProvider>
  );
}
