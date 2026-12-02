"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Transaction } from "@solana/web3.js";
import { useConnection, useWallet } from "@solana/wallet-adapter-react";
import Nav from "@/components/Nav";

type Act = { label: string; href: string; parameters?: { name: string; label: string }[] };
type Card = { icon: string; title: string; description: string; label: string; disabled?: boolean; links?: { actions: Act[] } };

// A live preview of the vault's Solana Action ("Blink"): the same card another app would show, driven by our own endpoint.
export default function BlinkPreview() {
  const { id } = useParams<{ id: string }>();
  const { connection } = useConnection();
  const { publicKey, signTransaction } = useWallet();
  const [card, setCard] = useState<Card | null>(null);
  const [err, setErr] = useState("");
  const [vals, setVals] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    fetch(`/api/actions/vault/${id}`)
      .then((r) => r.json())
      .then(setCard)
      .catch(() => setErr("Could not load the Blink."));
  }, [id]);

  async function run(a: Act, i: number) {
    if (!publicKey) return setMsg({ ok: false, text: "Connect your wallet first." });
    setBusy(true);
    setMsg(null);
    try {
      const href = a.href.replace("{amount}", encodeURIComponent(vals[i] || ""));
      const res = await fetch(href, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ account: publicKey.toBase58() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.message || "The Blink refused");
      const tx = Transaction.from(Buffer.from(data.transaction, "base64"));
      // Dry-run first so a failure shows the real reason instead of the wallet's generic error.
      const sim = await connection.simulateTransaction(tx);
      if (sim.value.err) {
        const tail = (sim.value.logs || []).slice(-4).join(" | ");
        throw new Error(`Dry run failed: ${JSON.stringify(sim.value.err)}. ${tail}`);
      }
      if (!signTransaction) throw new Error("This wallet can't sign transactions here");
      const signed = await signTransaction(tx);
      let sig: string;
      try {
        sig = await connection.sendRawTransaction(signed.serialize());
      } catch (se) {
        const logs = (se as { logs?: string[] })?.logs;
        throw new Error(`Send failed: ${(se as Error).message}${logs ? " | " + logs.slice(-3).join(" | ") : ""}`);
      }
      await connection.confirmTransaction(sig, "confirmed");
      setMsg({ ok: true, text: data.message || "Done" });
    } catch (e) {
      const inner = (e as { error?: { message?: string } })?.error?.message;
      setMsg({ ok: false, text: [e instanceof Error ? e.message : "Failed", inner].filter(Boolean).join(" · ") });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="wrap">
      <Nav />
      <h1 className="vtitle" style={{ marginTop: 32 }}>Blink preview</h1>
      <p className="note" style={{ color: "var(--soft)" }}>build v3</p>
      <p className="muted" style={{ maxWidth: 560 }}>
        This is the same card other apps can show from one Daiva link. Tap a button to commit straight from the card.
      </p>
      {err && <p className="msg-err">{err}</p>}
      {!card && !err && <p className="muted">Loading…</p>}
      {card && (
        <div className="cpanel" style={{ maxWidth: 480, marginTop: 24 }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={card.icon} alt="" style={{ width: "100%", borderRadius: 14 }} />
          <h2 style={{ marginTop: 16 }}>{card.title}</h2>
          <p className="sub">{card.description}</p>
          {card.disabled && <p className="note">{card.label}</p>}
          {card.links?.actions.map((a, i) => (
            <div key={i} style={{ marginTop: 12 }}>
              {a.parameters?.map((p) => (
                <input
                  key={p.name}
                  className="input"
                  inputMode="decimal"
                  placeholder={p.label}
                  value={vals[i] || ""}
                  onChange={(e) => setVals({ ...vals, [i]: e.target.value.replace(/[^0-9.]/g, "") })}
                  style={{ marginBottom: 8 }}
                />
              ))}
              <button type="button" className="go" style={{ marginTop: 0 }} disabled={busy || !publicKey} onClick={() => run(a, i)}>
                {busy ? "Confirm in your wallet…" : a.label}
              </button>
            </div>
          ))}
          {!publicKey && <p className="note">Connect your wallet (top right) to commit.</p>}
          {msg && <p className="note" style={{ color: msg.ok ? "#14804a" : "#b3261e" }}>{msg.text}</p>}
        </div>
      )}
    </div>
  );
}
