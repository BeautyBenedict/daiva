"use client";

import Link from "next/link";
import { useState } from "react";
import { useWallet } from "@solana/wallet-adapter-react";
import Logo from "./Logo";
import WalletButton from "./WalletButton";
import { CLUSTER } from "@/lib/config";

export default function Nav() {
  const { publicKey } = useWallet();
  const [state, setState] = useState<{ busy: boolean; text: string; ok: boolean }>({ busy: false, text: "", ok: true });

  async function faucet() {
    if (!publicKey) return;
    setState({ busy: true, text: "", ok: true });
    try {
      const res = await fetch("/api/faucet", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ wallet: publicKey.toBase58() }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setState({ busy: false, ok: true, text: "Sent 1,000 test USDC to your wallet." });
      } else {
        const wait = typeof data?.retryAfter === "number" ? ` Try again in ${Math.ceil(data.retryAfter / 60)} min.` : "";
        setState({ busy: false, ok: false, text: (data?.error || "The faucet said no.") + wait });
      }
    } catch {
      setState({ busy: false, ok: false, text: "Couldn't reach the faucet." });
    }
  }

  return (
    <>
      <nav className="nav">
        <Link href="/" className="logo">
          <Logo />
          Daiva
        </Link>
        <div className="navlinks">
          <Link href="/vaults">Vaults</Link>
          <Link href="/how">How it works</Link>
          <Link href="/stats">Stats</Link>
          <Link href="/create">Open a vault</Link>
          <span className="label" style={{ alignSelf: "center" }}>
            {CLUSTER === "mainnet-beta" ? "Mainnet" : "Devnet"}
          </span>
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 10, alignItems: "center" }}>
          {CLUSTER === "devnet" && publicKey && (
            <button type="button" className="btn btn-ghost btn-sm" onClick={faucet} disabled={state.busy}>
              {state.busy ? "Requesting…" : "Get test USDC"}
            </button>
          )}
          <WalletButton />
        </div>
      </nav>
      {state.text && (
        <p style={{ margin: "0 0 12px", textAlign: "right", fontSize: 14, color: state.ok ? "var(--yes)" : "var(--no)" }}>{state.text}</p>
      )}
    </>
  );
}
