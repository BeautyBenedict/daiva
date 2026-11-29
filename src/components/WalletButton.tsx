"use client";

import dynamic from "next/dynamic";

// Loaded in the browser only, so server and browser HTML always match.
const WalletMultiButton = dynamic(
  () => import("@solana/wallet-adapter-react-ui").then((m) => m.WalletMultiButton),
  { ssr: false }
);

export default function WalletButton() {
  return <WalletMultiButton />;
}
