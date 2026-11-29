import { Connection } from "@solana/web3.js";
import { PmAmmClient } from "@pm-amm/sdk";
import { PROGRAM_ID, RPC_URL, USDC_MINT } from "./config";
import { toView, type VaultView } from "./vault";

// Reads one vault on the server (for link previews). Returns null if anything goes wrong.
export async function getVaultServer(id: string): Promise<VaultView | null> {
  try {
    const n = Number(id);
    if (!Number.isInteger(n) || n < 0) return null;
    const client = PmAmmClient.readOnly(new Connection(RPC_URL, "confirmed"), PROGRAM_ID, USDC_MINT);
    const pda = client.vaultPda(n);
    const acc = await client.fetchVault(pda);
    return acc ? toView(pda, acc) : null;
  } catch {
    return null;
  }
}
