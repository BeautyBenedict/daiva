"use client";

import Link from "next/link";
import Logo from "./Logo";
import WalletButton from "./WalletButton";
import { CLUSTER } from "@/lib/config";

export default function Nav() {
  return (
    <nav className="nav">
      <Link href="/" className="logo">
        <Logo />
        Daiva
      </Link>
      <div className="navlinks">
        <Link href="/vaults">Vaults</Link>
        <Link href="/create">Open a vault</Link>
        <span className="label" style={{ alignSelf: "center" }}>
          {CLUSTER === "mainnet-beta" ? "Mainnet" : "Devnet"}
        </span>
      </div>
      <WalletButton />
    </nav>
  );
}
