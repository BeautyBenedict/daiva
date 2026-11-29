import { PublicKey } from "@solana/web3.js";

// "devnet" (free test money) is the default. Set NEXT_PUBLIC_CLUSTER=mainnet-beta in Vercel to go live with real USDC.
export const CLUSTER: "devnet" | "mainnet-beta" =
  process.env.NEXT_PUBLIC_CLUSTER === "mainnet-beta" ? "mainnet-beta" : "devnet";

export const RPC_URL =
  process.env.NEXT_PUBLIC_RPC_URL ||
  (CLUSTER === "mainnet-beta" ? "https://api.mainnet-beta.solana.com" : "https://api.devnet.solana.com");

// pm-AMM program (same ID on devnet and mainnet)
export const PROGRAM_ID = new PublicKey("GV1FMGHRYBjQLaghE5fnGuYCuCcpdt3GD5xEX3TwN16y");

// Collateral: mock USDC on devnet, real USDC on mainnet
export const USDC_MINT = new PublicKey(
  CLUSTER === "mainnet-beta"
    ? "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v"
    : "3WQ8hCqTNwjrh8WzE2XyoZoUrd1miPcwWfMkmFPUMEWZ"
);
