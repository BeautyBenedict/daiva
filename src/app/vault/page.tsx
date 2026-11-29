import { redirect } from "next/navigation";

// The old static example page. Real vaults live at /vaults.
export default function OldVaultPage() {
  redirect("/vaults");
}
