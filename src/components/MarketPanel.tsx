"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { PublicKey } from "@solana/web3.js";
import { useConnection } from "@solana/wallet-adapter-react";
import type { MarketAccount } from "@pm-amm/sdk";
import { capitalPhi, estimateSwapOutput, i80f48ToNumber, phi, priceFromReserves } from "@pm-amm/sdk/math";
import { usePmAmm } from "@/lib/usePmAmm";
import { money } from "@/lib/vault";
import { CLUSTER } from "@/lib/config";

type Msg = { kind: "ok" | "err"; text: string } | null;

// Reserves and L0 are stored as Q64.64 fixed point. Effective liquidity shrinks toward expiry.
// Solve effective liquidity from the reserves themselves using the pm-AMM invariant:
// y = L(uΦ(u)+φ(u)), x = L(uΦ(u)+φ(u)−u), u = (y−x)/L. This avoids relying on stored-liquidity scaling.
function solveL(x: number, y: number) {
  if (!(y > 0) || !(x >= 0)) return NaN;
  const g = (L: number) => {
    const u = (y - x) / L;
    return L * (u * capitalPhi(u) + phi(u)) - y;
  };
  let lo = Math.max(1e-9, Math.abs(y - x) / 8);
  let hi = (x + y) * 1000 + 1;
  if (g(lo) > 0 || g(hi) < 0) return NaN;
  for (let i = 0; i < 200; i++) {
    const mid = (lo + hi) / 2;
    if (g(mid) < 0) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

function snapshot(m: MarketAccount, nowSec: number) {
  const end = Number(m.endTs.toString());
  const start = Number(m.startTs.toString());
  const remaining = Math.max(0, end - nowSec);
  const x = i80f48ToNumber(m.reserveYes);
  const y = i80f48ToNumber(m.reserveNo);
  const lEff = solveL(x, y);
  const price = Number.isFinite(lEff) ? priceFromReserves(x, y, lEff) : NaN;
  return { x, y, lEff, price, label: "solved", end, remaining, duration: Math.max(1, end - start) };
}

export default function MarketPanel({ marketKey, isCreator }: { marketKey: string; isCreator: boolean }) {
  const { client, wallet } = usePmAmm();
  const { connection } = useConnection();
  const [market, setMarket] = useState<MarketAccount | null>(null);
  const [side, setSide] = useState<"yes" | "no">("yes");
  const [amount, setAmount] = useState("1");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<Msg>(null);
  const [bal, setBal] = useState<{ yes: number; no: number } | null>(null);
  const [lp, setLp] = useState<{ pending: boolean } | null>(null);

  const pk = useMemo(() => new PublicKey(marketKey), [marketKey]);

  const load = useCallback(async () => {
    try {
      const m = await client.fetchMarket(pk);
      setMarket(m);
      if (m && wallet) {
        const read = async (mint: PublicKey) => {
          const r = await connection.getParsedTokenAccountsByOwner(wallet.publicKey, { mint });
          return r.value.reduce((s: number, a) => s + (a.account.data.parsed.info.tokenAmount.uiAmount ?? 0), 0);
        };
        setBal({ yes: await read(m.yesMint), no: await read(m.noMint) });
        try {
          const lp = await client.accounts.lpPosition.fetchNullable(client.lpPosition(pk, wallet.publicKey));
          if (lp && !lp.shares.isZero()) {
            const pending = !lp.excessYes.isZero() || !lp.excessNo.isZero() || m.cumYesPerShare.gt(lp.yesPerShareCheckpoint) || m.cumNoPerShare.gt(lp.noPerShareCheckpoint);
            setLp({ pending });
          } else setLp(null);
        } catch {
          setLp(null);
        }
      } else {
        setBal(null);
        setLp(null);
      }
    } catch {
      /* keep last good state */
    }
  }, [client, connection, pk, wallet]);

  useEffect(() => {
    load();
    const t = setInterval(load, 15000);
    return () => clearInterval(t);
  }, [load]);

  if (!market) return <div className="panel"><p className="muted" style={{ margin: 0 }}>Loading market…</p></div>;

  const now = Math.floor(Date.now() / 1000);
  const s = snapshot(market, now);
  const sane = Number.isFinite(s.price) && s.price > 0 && s.price < 1;
  const yesPct = sane ? Math.round(s.price * 100) : null;
  const ended = now >= s.end;
  const resolved = market.resolved;
  const winner = market.winningSide === 1 ? "YES" : market.winningSide === 2 ? "NO" : null;
  const amt = Number(amount);

  const quote = sane && amt > 0 ? estimateSwapOutput(s.x, s.y, s.lEff, amt * 1e6, side) : null;
  const tokens = quote ? quote.output / 1e6 : 0;
  const minOut = quote ? Math.floor(quote.output * 0.97) : 0; // 3% slippage guard
  const blind = !quote && CLUSTER === "devnet" && !sane; // devnet only: trade without a preview

  async function run(done: string, fn: () => Promise<unknown>) {
    setBusy(true);
    setMsg(null);
    try {
      // The wallet can take long enough that the transaction expires; retry once with a fresh one.
      try {
        await fn();
      } catch (first) {
        if (/blockhash not found|block height exceeded|expired/i.test(first instanceof Error ? first.message : "")) await fn();
        else throw first;
      }
      setMsg({ kind: "ok", text: done });
      await load();
    } catch (e) {
      const raw = e instanceof Error ? e.message : "Transaction failed";
      setMsg({ kind: "err", text: /slippage/i.test(raw) ? "The price moved. Try again." : /blockhash not found|block height exceeded|expired/i.test(raw) ? "Your wallet took too long to confirm, so the transaction expired. Nothing was spent. Tap again and confirm within about 30 seconds." : /User rejected/i.test(raw) ? "You cancelled the request in your wallet." : raw });
    } finally {
      setBusy(false);
    }
  }

  const canTrade = !resolved && !ended;
  const hasWinning = resolved && bal && ((winner === "YES" && bal.yes > 0) || (winner === "NO" && bal.no > 0));

  return (
    <div className="panel">
      <h2>Market is live</h2>

      {sane ? (
        <>
          <div className="stats" style={{ marginTop: 12 }}>
            <div>
              <div className="stat-label">YES price</div>
              <div className="stat-value">{yesPct}¢</div>
            </div>
            <div>
              <div className="stat-label">NO price</div>
              <div className="stat-value">{100 - (yesPct ?? 0)}¢</div>
            </div>
            <div>
              <div className="stat-label">Ends in</div>
              <div className="stat-value">{ended ? "Ended" : s.remaining >= 3600 ? `${Math.floor(s.remaining / 3600)}h ${Math.floor((s.remaining % 3600) / 60)}m` : `${Math.max(1, Math.ceil(s.remaining / 60))}m`}</div>
            </div>
          </div>
          <div className="split" style={{ marginTop: 16 }}>
            <div style={{ width: `${s.price * 100}%`, background: "var(--yes)" }} />
            <div style={{ width: `${100 - s.price * 100}%`, background: "var(--no)" }} />
          </div>
        </>
      ) : !ended && !resolved ? (
        <p className="muted">Price unavailable right now.</p>
      ) : null}

      {CLUSTER === "devnet" && !sane && !ended && !resolved && (
        <p className="note" style={{ color: "var(--soft)", wordBreak: "break-all" }}>
          debug: {s.label} x={Math.round(s.x)} y={Math.round(s.y)} lEff={Math.round(s.lEff)} remaining={Math.round(s.remaining)}s of {s.duration}s price={String(s.price)}
        </p>
      )}

      {canTrade && (
        <p className="note">
          Trading stays open until the timer reaches zero. After that, {isCreator ? "you pick the winning side here" : "the creator picks the winning side"}, and holders of the winning side press Claim winnings.
        </p>
      )}

      {resolved && (
        <p className="sub" style={{ marginTop: 16 }}>
          Resolved: <strong>{winner ?? "?"}</strong> won. Each winning token pays $1.
        </p>
      )}

      {canTrade && (
        <div className="cpanel" style={{ marginTop: 20 }}>
          <div className="seg" style={{ marginTop: 0 }}>
            <button type="button" className={side === "yes" ? "on-yes" : ""} onClick={() => setSide("yes")}>
              Buy YES
            </button>
            <button type="button" className={side === "no" ? "on-no" : ""} onClick={() => setSide("no")}>
              Buy NO
            </button>
          </div>
          <label className="field-label" htmlFor="tamount">
            Amount (USDC)
          </label>
          <input
            id="tamount"
            className="input"
            inputMode="decimal"
            value={amount}
            onChange={(e) => setAmount(e.target.value.replace(/[^0-9.]/g, ""))}
          />
          <div className="amounts">
            {[1, 2, 5, 10].map((n) => (
              <button key={n} type="button" onClick={() => setAmount(String(n))}>
                ${n}
              </button>
            ))}
          </div>
          {quote && (
            <p className="note">
              You get about {tokens.toFixed(2)} {side.toUpperCase()} tokens. If {side.toUpperCase()} wins they pay{" "}
              {money(tokens)}; if it loses they pay $0. Price impact {(quote.priceImpact * 100).toFixed(1)}%.
            </p>
          )}
          <button
            type="button"
            className="go"
            disabled={busy || !wallet || (!quote && !blind) || !(amt >= 0.1)}
            style={{ opacity: busy || !wallet || (!quote && !blind) || !(amt >= 0.1) ? 0.6 : 1 }}
            onClick={() =>
              run(quote ? `Bought ${tokens.toFixed(2)} ${side.toUpperCase()}` : `Bought ${side.toUpperCase()}`, () =>
                client.send.swap(pk, side === "yes" ? "usdcToYes" : "usdcToNo", Math.round(amt * 1e6), minOut)
              )
            }
          >
            {busy ? "Confirm in your wallet…" : `Buy ${side.toUpperCase()} for $${amount || "0"}`}
          </button>
          {!wallet && <p className="note">Connect your wallet (top right) to trade.</p>}
          {blind && <p className="note">Price preview unavailable. The trade still works, but you won't see an estimate first.</p>}
        </div>
      )}

      {bal && (bal.yes > 0 || bal.no > 0) && (
        <div className="mine" style={{ marginTop: 16, background: "var(--surface-2, rgba(255,255,255,0.06))", color: "var(--text)" }}>
          <strong>Your tokens:</strong> {bal.yes.toFixed(2)} YES, {bal.no.toFixed(2)} NO
        </div>
      )}

      {resolved && lp && !lp.pending && (
        <p className="note" style={{ color: "#14804a" }}>Funder share claimed ✓</p>
      )}

      {resolved && lp?.pending && (
        <div className="cpanel" style={{ marginTop: 16 }}>
          <p className="sub" style={{ marginTop: 0 }}>
            You funded this market, so you own a share of its pool. Claim your share first, then claim your winnings.
          </p>
          <button
            type="button"
            className="go"
            disabled={busy}
            style={{ marginTop: 12, opacity: busy ? 0.6 : 1 }}
            onClick={() => run("Funder share claimed. Now claim your winnings.", () => client.send.claimLpResiduals(pk))}
          >
            {busy ? "Claiming…" : "Claim my funder share"}
          </button>
        </div>
      )}

      {hasWinning && (
        <div className="cpanel" style={{ marginTop: 16 }}>
          <p className="sub" style={{ marginTop: 0 }}>You hold winning tokens. Claim them for USDC.</p>
          <button
            type="button"
            className="go"
            disabled={busy}
            style={{ marginTop: 12, opacity: busy ? 0.6 : 1 }}
            onClick={() => run("Winnings claimed", () => client.send.claimWinnings(pk))}
          >
            {busy ? "Claiming…" : "Claim winnings"}
          </button>
        </div>
      )}

      {ended && !resolved && isCreator && (
        <div style={{ marginTop: 20 }}>
          <p className="sub">The market has ended. As the creator, you decide the result.</p>
          <div className="share-btns">
            <button type="button" className="primary" disabled={busy} onClick={() => run("Resolved YES", () => client.send.resolveMarket(pk, "yes"))}>
              Resolve YES
            </button>
            <button type="button" className="sbtn" style={{ color: "var(--text)" }} disabled={busy} onClick={() => run("Resolved NO", () => client.send.resolveMarket(pk, "no"))}>
              Resolve NO
            </button>
          </div>
        </div>
      )}
      {ended && !resolved && !isCreator && (
        <p className="note">Trading has ended. Waiting for the creator to resolve the result.</p>
      )}

      {msg && <p className="note" style={{ color: msg.kind === "ok" ? "#14804a" : "#b3261e" }}>{msg.text}</p>}
      <p className="note">Prices are estimates. Trading can lose money. Resolution is by the market creator, not an oracle.</p>
    </div>
  );
}
