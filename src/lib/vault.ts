import type { PublicKey } from "@solana/web3.js";
import { decodeName, type CommitmentVaultAccount } from "@pm-amm/sdk";

// Invisible tag (3 zero-width chars = 9 bytes) added to the name of vaults opened through Daiva.
export const DAIVA_MARK = "\u200b\u200d\u200b";

const micro = (n: { toString(): string }) => Number(n.toString()) / 1e6;

export type VaultView = {
  pda: string;
  id: string;
  name: string;
  yes: number;
  no: number;
  total: number;
  target: number;
  commitEnd: number;
  marketEnd: number;
  count: number;
  launched: boolean;
  yesPct: number;
  authority: string;
  market: string;
  daiva: boolean;
};

export function toView(pda: PublicKey, a: CommitmentVaultAccount): VaultView {
  const yes = micro(a.yesTotal);
  const no = micro(a.noTotal);
  const total = yes + no;
  const rawName = decodeName(a.name);
  return {
    pda: pda.toBase58(),
    id: a.vaultId.toString(),
    name: rawName.split(DAIVA_MARK).join("").trim(),
    daiva: rawName.includes(DAIVA_MARK),
    yes,
    no,
    total,
    target: micro(a.minTotal),
    commitEnd: Number(a.commitEndTs.toString()),
    marketEnd: Number(a.marketEndTs.toString()),
    count: a.commitCount,
    launched: a.launched,
    yesPct: total > 0 ? (yes / total) * 100 : 50,
    authority: a.authority.toBase58(),
    market: a.market.toBase58(),
  };
}

export function short(s: string) {
  return s.length > 10 ? `${s.slice(0, 4)}…${s.slice(-4)}` : s;
}

export function money(n: number) {
  return `$${n.toLocaleString("en-US", { maximumFractionDigits: 2 })}`;
}

export function timeLeft(endSec: number, nowSec: number) {
  const s = endSec - nowSec;
  if (s <= 0) return "Ended";
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  if (d > 0) return `${d}d ${h}h left`;
  if (h > 0) return `${h}h ${m}m left`;
  return `${m}m left`;
}

export function vaultStatus(v: VaultView, nowSec: number) {
  if (v.launched) return "Launched";
  if (nowSec < v.commitEnd) return "Funding open";
  return v.total >= v.target ? "Ready to launch" : "Target not met";
}
