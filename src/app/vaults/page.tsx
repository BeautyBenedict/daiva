"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import Nav from "@/components/Nav";
import { usePmAmm } from "@/lib/usePmAmm";
import { money, timeLeft, toView, vaultStatus, type VaultView } from "@/lib/vault";

export default function VaultsPage() {
  const { client, wallet } = usePmAmm();
  const [vaults, setVaults] = useState<VaultView[] | null>(null);
  const [error, setError] = useState("");
  const [tries, setTries] = useState(0);
  const [tab, setTab] = useState<"daiva" | "mine" | "all">("daiva");

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const all = await client.fetchAllVaults();
        if (cancelled) return;
        const views = all.map((v) => toView(v.publicKey, v.account));
        views.sort((a, b) => b.commitEnd - a.commitEnd);
        setVaults(views);
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : "Could not load vaults");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [client, tries]);

  const now = Math.floor(Date.now() / 1000);
  const me = wallet?.publicKey.toBase58();
  const shown = vaults ? vaults.filter((v) => (tab === "all" ? true : tab === "mine" ? !!me && v.authority === me : v.daiva)) : null;

  return (
    <div className="wrap">
      <Nav />
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 16, marginTop: 24 }}>
        <h1 className="vtitle">Vaults</h1>
        <Link href="/create" className="btn btn-amber btn-sm">
          Open a vault
        </Link>
      </div>

      <div className="seg" style={{ maxWidth: 360, marginTop: 20 }}>
        {(["daiva", "mine", "all"] as const).map((t) => (
          <button key={t} type="button" className={tab === t ? "on-yes" : ""} style={{ color: "var(--text)" }} onClick={() => setTab(t)}>
            {t === "daiva" ? "Daiva" : t === "mine" ? "Mine" : "All on-chain"}
          </button>
        ))}
      </div>
      {tab === "mine" && !me && <p className="muted" style={{ marginTop: 16 }}>Connect your wallet to see your vaults.</p>}
      {tab === "all" && <p className="muted" style={{ marginTop: 16, fontSize: 14 }}>Includes vaults from other apps on the shared pm-AMM program.</p>}

      {error && (
        <div style={{ marginTop: 24 }}>
          <p className="msg-err">The network is busy and couldn't load the vaults. Nothing is lost.</p>
          <button type="button" className="btn btn-amber btn-sm" onClick={() => { setError(""); setVaults(null); setTries((t) => t + 1); }}>
            Try again
          </button>
        </div>
      )}
      {!vaults && !error && <p className="muted" style={{ marginTop: 32 }}>Loading vaults…</p>}
      {shown && shown.length === 0 && (
        <p className="muted" style={{ marginTop: 32 }}>No vaults yet. Be the first to open one.</p>
      )}

      <div className="vlist">
        {shown?.map((v) => {
          const pct = v.target > 0 ? Math.min(100, (v.total / v.target) * 100) : 0;
          return (
            <Link key={v.pda} href={`/v/${v.id}`} className="vitem">
              <div className="row">
                <span className="status">{vaultStatus(v, now)}</span>
                <span className="muted" style={{ fontSize: 13 }}>{timeLeft(v.commitEnd, now)}</span>
              </div>
              <h2>{v.name || "Untitled vault"}</h2>
              <div className="track">
                <div className="fill" style={{ width: `${pct}%` }} />
              </div>
              <div className="meta">
                <span>
                  {money(v.total)} of {money(v.target)}
                </span>
                <span>{v.count} commits</span>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
