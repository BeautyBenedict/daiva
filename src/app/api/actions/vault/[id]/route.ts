import {
  ComputeBudgetProgram,
  Connection,
  PublicKey,
  Transaction,
} from "@solana/web3.js";
import { createAssociatedTokenAccountIdempotentInstruction, getAssociatedTokenAddressSync } from "@solana/spl-token";
import { PmAmmClient } from "@pm-amm/sdk";
import { PROGRAM_ID, RPC_URL, USDC_MINT } from "@/lib/config";
import { money, toView } from "@/lib/vault";

export const dynamic = "force-dynamic";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET,POST,PUT,OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, Content-Encoding, Accept-Encoding",
  "Content-Type": "application/json",
};

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: CORS });

async function loadVault(id: string) {
  const n = Number(id);
  if (!Number.isInteger(n) || n < 0) return null;
  const connection = new Connection(RPC_URL, "confirmed");
  const client = PmAmmClient.readOnly(connection, PROGRAM_ID, USDC_MINT);
  const pda = client.vaultPda(n);
  const acc = await client.fetchVault(pda);
  return acc ? { connection, client, pda, view: toView(pda, acc) } : null;
}

export async function OPTIONS() {
  return new Response(null, { headers: CORS });
}

export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await ctx.params;
    const v = await loadVault(id);
    const origin = new URL(req.url).origin;
    if (!v) return json({ message: "Vault not found" }, 404);
    const { view } = v;
    const now = Math.floor(Date.now() / 1000);
    const open = !view.launched && now < view.commitEnd;
    const base = `${origin}/api/actions/vault/${id}`;
    const description = `${money(view.total)} raised of ${money(view.target)} target · ${view.count} ${view.count === 1 ? "funder" : "funders"}. Commit USDC to help launch this market. You become a liquidity provider, not a bettor. Minimum $1.`;
    const payload: Record<string, unknown> = {
      type: "action",
      icon: `${origin}/v/${id}/opengraph-image`,
      title: view.name || "Daiva vault",
      description: open ? description : `${description} Funding is closed.`,
      label: "Commit",
    };
    if (!open) {
      payload.disabled = true;
      payload.label = "Funding closed";
    } else {
      payload.links = {
        actions: [
          { type: "transaction", label: "Commit $1 YES", href: `${base}?side=yes&amount=1` },
          { type: "transaction", label: "Commit $1 NO", href: `${base}?side=no&amount=1` },
          {
            type: "transaction",
            label: "Commit YES",
            href: `${base}?side=yes&amount={amount}`,
            parameters: [{ name: "amount", label: "USDC (min 1)", type: "number", required: true }],
          },
          {
            type: "transaction",
            label: "Commit NO",
            href: `${base}?side=no&amount={amount}`,
            parameters: [{ name: "amount", label: "USDC (min 1)", type: "number", required: true }],
          },
        ],
      };
    }
    return json(payload);
  } catch {
    return json({ message: "Could not load this vault" }, 500);
  }
}

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await ctx.params;
    const url = new URL(req.url);
    const side = url.searchParams.get("side");
    const amount = Number(url.searchParams.get("amount"));
    if (side !== "yes" && side !== "no") return json({ message: "Pick YES or NO" }, 400);
    if (!Number.isFinite(amount) || amount < 1 || amount > 1000) return json({ message: "Amount must be between $1 and $1,000" }, 400);

    const body = await req.json().catch(() => ({}));
    let payer: PublicKey;
    try {
      payer = new PublicKey(body?.account);
    } catch {
      return json({ message: "Invalid wallet" }, 400);
    }

    const v = await loadVault(id);
    if (!v) return json({ message: "Vault not found" }, 404);
    const now = Math.floor(Date.now() / 1000);
    if (v.view.launched || now >= v.view.commitEnd) return json({ message: "Funding for this vault is closed" }, 400);

    const ata = getAssociatedTokenAddressSync(USDC_MINT, payer);
    const commitIx = await v.client.ix.vaultCommit({
      signer: payer,
      vault: v.pda,
      side,
      amount: Math.floor(amount * 1e6),
    });

    const tx = new Transaction();
    tx.add(ComputeBudgetProgram.setComputeUnitLimit({ units: 400_000 }));
    tx.add(createAssociatedTokenAccountIdempotentInstruction(payer, ata, payer, USDC_MINT));
    tx.add(commitIx);
    tx.feePayer = payer;
    tx.recentBlockhash = (await v.connection.getLatestBlockhash("confirmed")).blockhash;

    const transaction = tx.serialize({ requireAllSignatures: false, verifySignatures: false }).toString("base64");
    return json({
      type: "transaction",
      transaction,
      message: `Committed $${amount} to ${side.toUpperCase()}. You are now a liquidity provider in this market.`,
    });
  } catch (e) {
    return json({ message: e instanceof Error ? e.message : "Could not build the transaction" }, 500);
  }
}
