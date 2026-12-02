"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { PublicKey } from "@solana/web3.js";
import type { CommitPositionAccount } from "@pm-amm/sdk";
import Nav from "@/components/Nav";
import MarketPanel from "@/components/MarketPanel";
import { usePmAmm } from "@/lib/usePmAmm";
import { money, short, timeLeft, toView, vaultStatus, type VaultView } from "@/lib/vault";

type Msg = { kind: "ok" | "err"; text: string } | null;

const micro = (n: { toString(): string }) => Number(n.toString()) / 1e6;

export default function VaultDetail() {
  const params = useParams<{ id: string }>();
  const { client, wallet } = usePmAmm();

  const [view, setView] = useState<VaultView | null>(null);
  const [pos, setPos] = useState<CommitPositionAccount | null>(null);
  const [missing, setMissing] = useState(false);
  const [side, setSide] = useState<"yes" | "no">("yes");
  const [amount, setAmount] = useState("1");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<Msg>(null);
  const [url, setUrl] = useState("");

  useEffect(() => {
    setUrl(window.location.href);
  }, []);

  const load = useCallback(async () => {
    try {
      const id = Number(params.id);
      if (!Number.isInteger(id)) {
        setMissing(true);
        return;
      }
      const pda = client.vaultPda(id);
      const acc = await client.fetchVault(pda);
      if (!acc) {
        setMissing(true);
        return;
      }
      setView(toView(pda, acc));
      setPos(wallet ? await client.fetchCommitPosition(pda, wallet.publicKey) : null);
    } catch {
      setMissing(true);
    }
  }, [client, params.id, wallet]);

  useEffect(() => {
    load();
  }, [load]);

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
      setMsg({
        kind: "err",
        text: /MIN_COMMIT|below min/i.test(raw)
          ? "The smallest commit is $1. Try $1 or more."
          : /blockhash not found|block height exceeded|expired/i.test(raw)
            ? "Your wallet took too long to confirm, so the transaction expired. Nothing was spent. Tap again and confirm within about 30 seconds."
            : /User rejected/i.test(raw)
              ? "You cancelled the request in your wallet."
              : raw,
      });
    } finally {
      setBusy(false);
    }
  }

  if (missing) {
    return (
      <div className="wrap">
        <Nav />
        <p className="muted" style={{ marginTop: 40 }}>
          We couldn't find this vault. <Link href="/vaults" className="accent">See all vaults</Link>
        </p>
      </div>
    );
  }

  if (!view) {
    return (
      <div className="wrap">
        <Nav />
        <p className="muted" style={{ marginTop: 40 }}>Loading vault…</p>
      </div>
    );
  }

  const now = Math.floor(Date.now() / 1000);
  const status = vaultStatus(view, now);
  const fundingOpen = !view.launched && now < view.commitEnd;
  const canLaunch = !view.launched && now >= view.commitEnd && view.total >= view.target;
  const canRefund = !view.launched && now >= view.commitEnd && view.total < view.target && !!pos;
  const canClaim = view.launched && !!pos && !pos.claimed;
  const pct = view.target > 0 ? Math.min(100, (view.total / view.target) * 100) : 0;
  const amountNum = Number(amount);
  const yesPct = Math.round(view.yesPct);

  const shareText = encodeURIComponent(`Help fund this prediction market: ${view.name}`);
  const shareUrl = encodeURIComponent(url);

  return (
    <div className="wrap">
      <Nav />
      <p className="crumbs">
        <Link href="/">Home</Link> / <Link href="/vaults">Vaults</Link> / {short(view.pda)}
      </p>

      <div className="vgrid">
        <div className="vleft">
          <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 10 }}>
            <span className="status">{status}</span>
          </div>

          <h1 className="vtitle">{view.name || "Untitled vault"}</h1>

          <div className="facts">
            <span>Opened by {short(view.authority)}</span>
            <span>{timeLeft(view.commitEnd, now)}</span>
            <span>Collateral: USDC</span>
          </div>

          <div className="panel">
            <div className="raised" style={{ marginTop: 0 }}>
              <span className="big" style={{ fontSize: 52 }}>
                {money(view.total)}
              </span>
              <span className="muted" style={{ fontSize: 17 }}>
                raised of {money(view.target)} target
              </span>
            </div>
            <div className="track" style={{ height: 12, marginTop: 16 }}>
              <div className="fill" style={{ width: `${pct}%` }} />
            </div>
            <div className="stats">
              <div>
                <div className="stat-label">Funders</div>
                <div className="stat-value">{view.count}</div>
              </div>
              <div>
                <div className="stat-label">Funding</div>
                <div className="stat-value">{timeLeft(view.commitEnd, now)}</div>
              </div>
              <div>
                <div className="stat-label">Opening price</div>
                <div className="stat-value">{yesPct}% YES</div>
              </div>
            </div>
            <div className="split" style={{ marginTop: 20 }}>
              <div style={{ width: `${view.yesPct}%`, background: "var(--yes)" }} />
              <div style={{ width: `${100 - view.yesPct}%`, background: "var(--no)" }} />
            </div>
          </div>

          <div className="panel next">
            <h2>What happens next</h2>
            <div className="next-list">
              <p>
                <strong>Target met before the deadline:</strong> anyone can launch the market on the pm-AMM at the price
                the commits set, and committers become its liquidity providers.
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

          {view.launched && (
            <MarketPanel marketKey={view.market} isCreator={!!wallet && wallet.publicKey.toBase58() === view.authority} />
          )}
        </div>

        <div className="vright">
          <div className="cpanel">
            <h2>{fundingOpen ? "Commit USDC" : "Vault actions"}</h2>

            {fundingOpen && (
              <>
                <p className="sub">Your side helps set the opening price. You become a liquidity provider, not a bettor. The smallest commit is $1.</p>
                <div className="seg">
                  <button type="button" className={side === "yes" ? "on-yes" : ""} onClick={() => setSide("yes")}>
                    YES
                  </button>
                  <button type="button" className={side === "no" ? "on-no" : ""} onClick={() => setSide("no")}>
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
                  {[1, 2, 5, 10].map((n) => (
                    <button key={n} type="button" onClick={() => setAmount(String(n))}>
                      ${n}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  className="go"
                  disabled={busy || !wallet || !(amountNum >= 1)}
                  style={{ opacity: busy || !wallet || !(amountNum >= 1) ? 0.6 : 1 }}
                  onClick={() =>
                    run(`Committed $${amountNum} to ${side.toUpperCase()}`, () =>
                      client.send.vaultCommit(client.vaultPda(Number(view.id)), side, amountNum)
                    )
                  }
                >
                  {busy ? "Confirm in your wallet…" : `Commit $${amount || "0"} to ${side.toUpperCase()}`}
                </button>
                {!wallet && <p className="note">Connect your wallet (top right) to commit.</p>}
                <p className="note">
                  Commits are locked until funding ends ({timeLeft(view.commitEnd, now)}). If the target isn't met by then, a Refund
                  button appears here and your USDC comes back 1:1.
                </p>
                <p className="note">
                  If everyone commits to the same side, the market opens at an extreme price (about 99%) and is hard to trade, so a mix of YES and NO is healthier. Liquidity providers can lose money. To bet on the outcome, trade once the market is live. Only commit what you can afford to lose.
                </p>
              </>
            )}

            {!fundingOpen && !canLaunch && !canRefund && !canClaim && (
              <p className="sub">Nothing to do here right now.</p>
            )}

            {canLaunch && (
              <>
                <p className="sub">The target was met. Anyone can launch the market.</p>
                <button
                  type="button"
                  className="go"
                  disabled={busy || !wallet}
                  style={{ opacity: busy || !wallet ? 0.6 : 1 }}
                  onClick={() => run("Market launched", () => client.send.launchVaultMarket(client.vaultPda(Number(view.id))))}
                >
                  {busy ? "Launching…" : "Launch market"}
                </button>
              </>
            )}

            {canRefund && (
              <>
                <p className="sub">The target wasn't met. You can ask for your USDC back.</p>
                <button
                  type="button"
                  className="go"
                  disabled={busy}
                  style={{ opacity: busy ? 0.6 : 1 }}
                  onClick={() => run("Refund sent", () => client.send.refundCommit(client.vaultPda(Number(view.id))))}
                >
                  {busy ? "Refunding…" : "Refund my commit"}
                </button>
              </>
            )}

            {canClaim && (
              <>
                <p className="sub">The market is live. Claim your liquidity position.</p>
                <button
                  type="button"
                  className="go"
                  disabled={busy}
                  style={{ opacity: busy ? 0.6 : 1 }}
                  onClick={() =>
                    run("Position claimed", () =>
                      client.send.claimCommitter(client.vaultPda(Number(view.id)), new PublicKey(view.market))
                    )
                  }
                >
                  {busy ? "Claiming…" : "Claim my position"}
                </button>
              </>
            )}

            {pos && (
              <div className="mine">
                <strong>Your commit:</strong> {money(micro(pos.yesAmount))} on YES, {money(micro(pos.noAmount))} on NO
                <br />
                {view.launched
                  ? pos.claimed
                    ? "The market is live and your position is claimed."
                    : "The market is live. Claim your position with the button above."
                  : fundingOpen
                    ? `Locked until funding ends in ${timeLeft(view.commitEnd, now).replace(" left", "")}. If the target isn't met, the Refund button appears here.`
                    : canLaunch
                      ? "The target was met. Launch the market, then claim your position."
                      : "The target wasn't met. Use the Refund button above to get your USDC back."}
              </div>
            )}
            {msg && <p className="note" style={{ color: msg.kind === "ok" ? "#14804a" : "#b3261e" }}>{msg.text}</p>}
          </div>

          <div className="share">
            <h2>Share this vault</h2>
            <p className="sub">The more people who see it, the faster it funds.</p>
            <div className="link-box">{url}</div>
            <div className="share-btns">
              <button
                type="button"
                className="primary"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(url);
                    setMsg({ kind: "ok", text: "Link copied" });
                  } catch {
                    setMsg({ kind: "err", text: "Couldn't copy. Select the link and copy it." });
                  }
                }}
              >
                Copy link
              </button>
              <a className="sbtn" href={`https://t.me/share/url?url=${shareUrl}&text=${shareText}`} target="_blank" rel="noreferrer">
                Telegram
              </a>
              <a className="sbtn" href={`https://wa.me/?text=${shareText}%20${shareUrl}`} target="_blank" rel="noreferrer">
                WhatsApp
              </a>
              <Link className="sbtn" href={`/blink/${view.id}`}>
                Blink
              </Link>
              <a className="sbtn" href={`https://twitter.com/intent/tweet?text=${shareText}&url=${shareUrl}`} target="_blank" rel="noreferrer">
                X
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
