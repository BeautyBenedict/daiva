import type { Metadata } from "next";
import VaultDetail from "@/components/VaultDetail";
import { getVaultServer } from "@/lib/serverVault";
import { money } from "@/lib/vault";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const v = await getVaultServer(id);
  if (!v) return { title: "Vault · Daiva" };
  const description = `${money(v.total)} raised of ${money(v.target)} · ${v.count} ${v.count === 1 ? "funder" : "funders"}. Help fund this market on Daiva.`;
  return {
    title: `${v.name} · Daiva`,
    description,
    openGraph: { title: v.name, description },
    twitter: { card: "summary_large_image", title: v.name, description },
  };
}

export default function VaultPage() {
  return <VaultDetail />;
}
