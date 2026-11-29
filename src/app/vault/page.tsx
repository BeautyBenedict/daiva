"use client";

import Link from "next/link";
import { useState } from "react";
import Logo from "@/components/Logo";

const commits = [
  { wallet: "9fT2…c1A", side: "YES", amount: "$50", when: "2h ago" },
  { wallet: "Bq7M…x9L", side: "YES", amount: "$25", when: "5h ago" },
  { wallet: "3nKd…v2R", side: "NO", amount: "$10", when: "9h ago" },
  { wallet: "H8wE…p4Z", side: "YES", amount: "$100", when: "1d ago" },
  { wallet: "Zr5c…m7T", side: "NO", amount: "$20", when: "1d ago" },
];

export default function VaultPage() {
  const [side, setSide] = useState<"YES" | "NO">("YES");
  const [amount, setAmount] = useState("25");

  return (
    <div className="wrap">
      <nav className="nav">
        <Link href="/" className="logo">
          <Logo />
          Daiva
        </Link>
        <button type="button" className="btn btn-ghost btn-sm">
          Connect wallet
        </button>
      </nav>

      <p className="crumbs">
        <Link href="/">Home</Link> / Vaults / Example
      </p>

      <div className="vgrid">
        <div className="vleft">
          <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 10 }}>
            <span className="status">Funding open</span>
            <span className="label">Example vault</span>
          </div>

          <h1 className="vtitle">
            Will SOL close <span className="serif accent">above $150</span> on Dec 15?
          </h1>

          <div className="facts">
            <span>Opened by 7xKp…3dQ</span>
            <span>Resolves Dec 15, 2026</span>
            <span>Collateral: USDC</span>
          </div>

          <div className="panel">
            <div className="raised" style={{ marginTop: 0 }}>
              <span className="big" style={{ fontSize: 52 }}>
                $640
              </span>
              <span className="muted" style={{ fontSize: 17 }}>
                raised of $1,000 target
              </span>
            </div>
            <div className="track" style={{ height: 12, marginTop: 16 }}>
              <div className="fill" style={{ width: "64%" }} />
            </div>
            <div className="stats">
              <div>
                <div className="stat-label">Committers</div>
                <div className="stat-value">23</div>
              </div>
              <div>
                <div className="stat-label">Time left</div>
                <div className="stat-value">2d 14h</div>
              </div>
              <div>
                <div className="stat-label">Opening price</div>
                <div className="stat-value">62% YES</div>
              </div>
            </div>
            <div className="split" style={{ marginTop: 20 }}>
              <div style={{ width: "62%", background: "var(--yes)" }} />
              <div style={{ width: "38%", background: "var(--no)" }} />
            </div>
          </div>

          <div className="panel next">
            <h2>What happens next</h2>
            <div className="next-list">
              <p>
                <strong>Target met before the deadline:</strong> the market launches on the pm-AMM at the price the
                commits set, and committers become its liquidity providers.
              </p>
              <p>
                <strong>Target not met:</strong> the market doesn't launch.
              </p>
              <p>
                <strong>Who decides the result:</strong> the creator resolves the market after it ends. There is no
                oracle yet, so only fund vaults whose creator you trust.
              </p>
            </div>
          </div>

          <div className="panel">
            <div className="row" style={{ alignItems: "baseline", flexWrap: "wrap" }}>
              <h2>Recent commits</h2>
              <span className="label">Example data</span>
            </div>
            <div style={{ marginTop: 12 }}>
              {commits.map((c) => (
                <div key={c.wallet} className="commit-row">
                  <span className="who">{c.wallet}</span>
                  <span className="side" style={{ color: c.side === "YES" ? "var(--yes)" : "var(--no)" }}>
                    {c.side}
                  </span>
                  <span className="amt">{c.amount}</span>
                  <span className="when">{c.when}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="vright">
          <div className="cpanel">
            <h2>Commit USDC</h2>
            <p className="sub">Pick the side you believe in and how much to put in.</p>

            <div className="seg">
              <button type="button" className={side === "YES" ? "on-yes" : ""} onClick={() => setSide("YES")}>
                YES
              </button>
              <button type="button" className={side === "NO" ? "on-no" : ""} onClick={() => setSide("NO")}>
                NO
              </button>
            </div>

            <label className="field-label" htmlFor="amount">
              Amount (USDC)
            </label>
            <input
              id="amount"
              className="input"
              inputMode="decimal"
              value={amount}
              onChange={(e) => setAmount(e.target.value.replace(/[^0-9.]/g, ""))}
            />
            <div className="amounts">
              {[5, 10, 25, 50].map((n) => (
                <button key={n} type="button" onClick={() => setAmount(String(n))}>
                  ${n}
                </button>
              ))}
            </div>

            <button type="button" className="go">
              Commit ${amount || "0"} to {side}
            </button>
            <p className="note">
              You'll be asked to connect a wallet. Committers become liquidity providers if the market launches.
            </p>
          </div>

          <div className="share">
            <h2>Share this vault</h2>
            <p className="sub">The more people who see it, the faster it funds.</p>
            <div className="link-box">daiva.app/v/sol-150</div>
            <div className="share-btns">
              <button type="button" className="primary">
                Copy link
              </button>
              <button type="button">Telegram</button>
              <button type="button">WhatsApp</button>
              <button type="button">X</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
