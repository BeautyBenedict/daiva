"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import Nav from "@/components/Nav";
import { CLUSTER } from "@/lib/config";
import { usePmAmm } from "@/lib/usePmAmm";
import { money, short, toView, vaultStatus, type VaultView } from "@/lib/vault";

export default function StatsPage() {
  const { client } = usePmAmm();
  const [vaults, setVaults] = useState<VaultView[] | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const all = await client.fetchAllVaults();
        if (!cancelled) setVaults(all.map((v) => toView(v.publicKey, v.account)));
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : "Could not load the numbers");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [client]);

  const now = Math.floor(Date.now() / 1000);
  const list = vaults ?? [];
  const raised = list.reduce((a, v) => a + v.total, 0);
  const commits = list.reduce((a, v) => a + v.count, 0);
  const launched = list.filter((v) => v.launched).length;
  const open = list.filter((v) => !v.launched && now < v.commitEnd).length;
  const creators = new Set(list.map((v) => v.authority)).size;
  const top = [...list].sort((a, b) => b.total - a.total).slice(0, 8);

  const tiles = [
    { label: "Vaults opened", value: String(list.length) },
    { label: "USDC committed", value: money(raised) },
    { label: "Commits", value: String(commits) },
    { label: "Markets launched", value: String(launched) },
    { label: "Open for funding", value: String(open) },
    { label: "Creators", value: String(creators) },
  ];

  return (
    <div className="wrap">
      <Nav />
      <div style={{ marginTop: 24 }}>
        <span className="label">Live from Solana {CLUSTER === "mainnet-beta" ? "mainnet" : "devnet"}</span>
        <h1 className="vtitle" style={{ marginTop: 10 }}>
          Vaults in <span className="serif accent">numbers</span>
        </h1>
        <p className="muted" style={{ margin: "14px 0 0", maxWidth: 560 }}>
          Every figure is read straight from the chain, not from our database. These cover all vaults on the shared pm-AMM program, including ones opened by other apps and testers, not only Daiva.
        </p>
      </div>

      {error && <p className="msg-err">{error}</p>}
      {!vaults && !error && <p className="muted" style={{ marginTop: 32 }}>Reading the chain…</p>}

      {vaults && (
        <>
          <div className="stats" style={{ marginTop: 36, gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))" }}>
            {tiles.map((t) => (
              <div key={t.label} className="panel" style={{ padding: 24 }}>
                <div className="stat-label">{t.label}</div>
                <div className="stat-value" style={{ fontSize: 34, marginTop: 8 }}>
                  {t.value}
                </div>
              </div>
            ))}
          </div>

          <div className="panel" style={{ marginTop: 28, marginBottom: 96 }}>
            <h2>Top vaults by USDC raised</h2>
            {top.length === 0 && <p className="muted" style={{ marginTop: 12 }}>No vaults yet.</p>}
            <div style={{ marginTop: 12 }}>
              {top.map((v) => (
                <Link key={v.pda} href={`/v/${v.id}`} className="commit-row">
                  <span className="who">{v.name || short(v.pda)}</span>
                  <span className="side" style={{ color: "var(--accent)" }}>{vaultStatus(v, now)}</span>
                  <span className="amt">{money(v.total)}</span>
                </Link>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
