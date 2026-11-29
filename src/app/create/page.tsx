"use client";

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
  { label: "1 day", secs: 86400 },
  { label: "3 days", secs: 3 * 86400 },
  { label: "7 days", secs: 7 * 86400 },
  { label: "14 days", secs: 14 * 86400 },
];

export default function CreatePage() {
  const router = useRouter();
  const { client, wallet } = usePmAmm();
  const [question, setQuestion] = useState("");
  const [target, setTarget] = useState("100");
  const [commitSecs, setCommitSecs] = useState(commitOptions[2].secs);
  const [marketSecs, setMarketSecs] = useState(marketOptions[1].secs);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const bytes = new TextEncoder().encode(question).length;
  const targetNum = Number(target);
  const valid = question.trim().length > 0 && bytes <= 64 && targetNum >= 1;

  async function submit() {
    setError("");
    if (!wallet) {
      setError("Connect your wallet first.");
      return;
    }
    setBusy(true);
    try {
      const res = await client.send.createVault({
        name: question.trim(),
        commitDurationSecs: commitSecs,
        marketDurationSecs: marketSecs,
        minTotalUsdc: targetNum,
      });
      router.push(`/v/${res.vaultId}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not open the vault");
      setBusy(false);
    }
  }

  return (
    <div className="wrap">
      <Nav />
      <div className="create">
        <div className="cpanel">
          <h2>Open a vault</h2>
          <p className="sub">Ask a YES/NO question and set how much your group needs to fund it.</p>

          <label className="field-label" htmlFor="question">
            Question
          </label>
          <input
            id="question"
            className="input"
            style={{ fontSize: 17 }}
            placeholder="Will SOL close above $150 on Dec 15?"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
          />
          <p className="note" style={{ color: bytes > 64 ? "var(--no)" : undefined }}>
            {bytes}/64 characters
          </p>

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

          <button type="button" className="go" disabled={!valid || busy} onClick={submit} style={{ opacity: !valid || busy ? 0.6 : 1 }}>
            {busy ? "Opening…" : "Open vault"}
          </button>
          {!wallet && <p className="note">Connect your wallet (top right) to continue.</p>}
          {error && <p className="note" style={{ color: "#b3261e" }}>{error}</p>}
          {CLUSTER === "devnet" && (
            <p className="note">
              You're on devnet, so everything uses free test money. You need a little devnet SOL for fees; the{" "}
              <a href="https://pm-amm-devnet.vercel.app" target="_blank" rel="noreferrer" style={{ textDecoration: "underline" }}>
                pm-AMM demo app
              </a>{" "}
              has a test USDC faucet.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
