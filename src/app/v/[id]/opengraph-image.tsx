import { ImageResponse } from "next/og";
import { getVaultServer } from "@/lib/serverVault";
import { money } from "@/lib/vault";

export const runtime = "nodejs";
export const alt = "A Daiva vault";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const v = await getVaultServer(id);
  const name = v?.name || "Community-funded prediction market";
  const total = v?.total ?? 0;
  const target = v?.target ?? 0;
  const pct = target > 0 ? Math.min(100, (total / target) * 100) : 0;

  return new ImageResponse(
    (
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          width: "100%",
          height: "100%",
          background: "#0C0F0E",
          color: "#F3F2EC",
          padding: 64,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14, fontSize: 36, fontWeight: 700 }}>
            <div style={{ display: "flex", width: 40, height: 40, borderRadius: 20, background: "#F2B544" }} />
            <div style={{ display: "flex" }}>Daiva</div>
          </div>
          <div
            style={{
              display: "flex",
              fontSize: 24,
              color: "#F2B544",
              border: "2px solid #F2B544",
              borderRadius: 999,
              padding: "6px 22px",
            }}
          >
            Help fund this market
          </div>
        </div>

        <div style={{ display: "flex", fontSize: 68, fontWeight: 700, lineHeight: 1.1, letterSpacing: -2 }}>{name}</div>

        {v ? (
        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <div style={{ display: "flex", alignItems: "baseline", gap: 16 }}>
            <div style={{ display: "flex", fontSize: 64, fontWeight: 700 }}>{money(total)}</div>
            <div style={{ display: "flex", fontSize: 30, color: "#8A948F" }}>
              {`raised of ${money(target)}${v ? ` · ${v.count} ${v.count === 1 ? "funder" : "funders"}` : ""}`}
            </div>
          </div>
          <div style={{ display: "flex", width: "100%", height: 20, borderRadius: 10, background: "#232B28" }}>
            <div style={{ display: "flex", width: `${pct}%`, height: 20, borderRadius: 10, background: "#F2B544" }} />
          </div>
        </div>
        ) : (
          <div style={{ display: "flex", fontSize: 30, color: "#8A948F" }}>Fund it together. Then trade it.</div>
        )}
      </div>
    ),
    size
  );
}
