"use client";

import { DAIVA_MARK } from "@/lib/vault";
import { useRouter } from "next/navigation";
import { useState } from "react";
import Nav from "@/components/Nav";
import { CLUSTER } from "@/lib/config";
import { usePmAmm } from "@/lib/usePmAmm";

const commitOptions = [
  { label: "1 hour", secs: 3600 },
  { label: "6 hours", secs: 6 * 3600 },
  { label: "24 hours", secs: 24 * 3600 },
  { label: "3 days", secs: 3 * 86400 },
  { label: "7 days", secs: 7 * 86400 },
];

const marketOptions = [
  { label: "1 hour (quick demo)", secs: 3600 },
  { label: "6 hours", secs: 6 * 3600 },
  { label: "1 day", secs: 86400 },
  { label: "3 days", secs: 3 * 86400 },
  { label: "7 days", secs: 7 * 86400 },
  { label: "14 days", secs: 14 * 86400 },
];

const assets = ["SOL", "BTC", "ETH"];

function fmtDate(iso: string) {
  const d = new Date(`${iso}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
}

export default function CreatePage() {
  const router = useRouter();
  const { client, wallet } = usePmAmm();

  const [mode, setMode] = useState<"guided" | "custom">("guided");
  const [asset, setAsset] = useState("SOL");
  const [dir, setDir] = useState<"above" | "below">("above");
  const [price, setPrice] = useState("");
  const [date, setDate] = useState("");
  const [custom, setCustom] = useState("");

  const [target, setTarget] = useState("100");
  const [commitSecs, setCommitSecs] = useState(commitOptions[2].secs);
  const [marketSecs, setMarketSecs] = useState(3 * 86400);
  const [confirmed, setConfirmed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const priceNum = Number(price);
  const guided =
    priceNum > 0 && date
      ? `Will ${asset} close ${dir} $${priceNum.toLocaleString("en-US")} on ${fmtDate(date)}?`
      : "";
  const question = mode === "guided" ? guided : custom.trim();

  const bytes = new TextEncoder().encode(question).length;
  const targetNum = Number(target);
  const today = new Date().toISOString().slice(0, 10);

  const problems: string[] = [];
  if (question.length > 0) {
    if (question.length < 12) problems.push("That's very short. Say what has to happen and by when.");
    if (!question.endsWith("?")) problems.push("End the question with a question mark.");
    if (bytes + 9 > 64) problems.push(`Too long: ${bytes}/55 characters. Shorten it.`);
  }

  const valid = question.length >= 12 && question.endsWith("?") && bytes + 9 <= 64 && targetNum >= 1 && confirmed;

  async function submit() {
    setError("");
    if (!wallet) {
      setError("Connect your wallet first.");
      return;
    }
    setBusy(true);
    try {
      const res = await client.send.createVault({
        name: question + DAIVA_MARK,
        commitDurationSecs: commitSecs,
        marketDurationSecs: marketSecs,
        minTotalUsdc: targetNum,
      });
      router.push(`/v/${res.vaultId}`);
    } catch (e) {
      const raw = e instanceof Error ? e.message : "Could not open the vault";
      setError(/blockhash not found|block height exceeded|expired/i.test(raw) ? "The network did not accept the transaction in time. Nothing was spent. Tap Open vault again and confirm quickly." : /User rejected/i.test(raw) ? "You cancelled the request in your wallet." : raw);
      setBusy(false);
    }
  }

  const commitLabel = commitOptions.find((o) => o.secs === commitSecs)?.label;
  const marketLabel = marketOptions.find((o) => o.secs === marketSecs)?.label;

  return (
    <div className="wrap">
      <Nav />
      <div className="create">
        <div className="cpanel">
          <h2>Open a vault</h2>
          <p className="sub">Ask a YES/NO question and set how much your group needs to fund it.</p>

          <div className="seg" style={{ marginTop: 22 }}>
            <button type="button" className={mode === "guided" ? "on-yes" : ""} style={mode === "guided" ? { background: "var(--accent)" } : undefined} onClick={() => setMode("guided")}>
              Price question
            </button>
            <button type="button" className={mode === "custom" ? "on-yes" : ""} style={mode === "custom" ? { background: "var(--accent)" } : undefined} onClick={() => setMode("custom")}>
              Write my own
            </button>
          </div>

          {mode === "guided" ? (
            <>
              <label className="field-label" htmlFor="asset">
                Asset
              </label>
              <select id="asset" className="input select" value={asset} onChange={(e) => setAsset(e.target.value)}>
                {assets.map((a) => (
                  <option key={a} value={a}>
                    {a}
                  </option>
                ))}
              </select>

              <label className="field-label" htmlFor="dir">
                Will it close…
              </label>
              <select id="dir" className="input select" value={dir} onChange={(e) => setDir(e.target.value as "above" | "below")}>
                <option value="above">above</option>
                <option value="below">below</option>
              </select>

              <label className="field-label" htmlFor="price">
                Price (USD)
              </label>
              <input
                id="price"
                className="input"
                inputMode="decimal"
                placeholder="160"
                value={price}
                onChange={(e) => setPrice(e.target.value.replace(/[^0-9.]/g, ""))}
              />

              <label className="field-label" htmlFor="date">
                On this date (UTC)
              </label>
              <input id="date" type="date" className="input" min={today} value={date} onChange={(e) => setDate(e.target.value)} />
            </>
          ) : (
            <>
              <label className="field-label" htmlFor="question">
                Your question
              </label>
              <input
                id="question"
                className="input"
                style={{ fontSize: 17 }}
                placeholder="Will Nigeria win the match on Dec 5?"
                value={custom}
                onChange={(e) => setCustom(e.target.value)}
              />
              <p className="note">Say what must happen and by when. Example: "Will SOL close above $160 on Dec 1?"</p>
            </>
          )}

          <label className="field-label" htmlFor="target">
            Funding target (USDC)
          </label>
          <input
            id="target"
            className="input"
            inputMode="decimal"
            value={target}
            onChange={(e) => setTarget(e.target.value.replace(/[^0-9.]/g, ""))}
          />
          <p className="note" style={{ marginTop: 8 }}>
            {targetNum > 0 && targetNum < 20
              ? "A small pool moves a lot on small trades. A $1 trade can shift the price by 20% or more. Aim for $20 or more for a smoother market."
              : "Larger pools trade more smoothly. Small trades barely move the price."}
          </p>

          <label className="field-label" htmlFor="commit">
            Funding stays open for
          </label>
          <select id="commit" className="input select" value={commitSecs} onChange={(e) => setCommitSecs(Number(e.target.value))}>
            {commitOptions.map((o) => (
              <option key={o.secs} value={o.secs}>
                {o.label}
              </option>
            ))}
          </select>

          <label className="field-label" htmlFor="market">
            Market runs for
          </label>
          <select id="market" className="input select" value={marketSecs} onChange={(e) => setMarketSecs(Number(e.target.value))}>
            {marketOptions.map((o) => (
              <option key={o.secs} value={o.secs}>
                {o.label}
              </option>
            ))}
          </select>

          <div className="qprev">
            <div className="qprev-label">This is how your vault will read</div>
            <div className="qprev-q">{question || "Your question will appear here"}</div>
            <div className="qprev-meta">
              Target ${targetNum || 0} · Funding open {commitLabel} · Market runs {marketLabel}
            </div>
          </div>

          {problems.map((p) => (
            <p key={p} className="note" style={{ color: "#b3261e" }}>
              {p}
            </p>
          ))}

          <label className="check">
            <input type="checkbox" checked={confirmed} onChange={(e) => setConfirmed(e.target.checked)} />
            <span>I've read the question twice. I understand it can't be edited after the vault opens.</span>
          </label>

          <button type="button" className="go" disabled={!valid || busy} onClick={submit} style={{ opacity: !valid || busy ? 0.6 : 1 }}>
            {busy ? "Opening…" : "Open vault"}
          </button>
          {!wallet && <p className="note">Connect your wallet (top right) to continue.</p>}
          {error && (
            <p className="note" style={{ color: "#b3261e" }}>
              {error}
            </p>
          )}
          {CLUSTER === "devnet" && (
            <p className="note">You're on devnet, so everything uses free test money. Use the Get test USDC button at the top once your wallet is connected.</p>
          )}
        </div>
      </div>
    </div>
  );
}
