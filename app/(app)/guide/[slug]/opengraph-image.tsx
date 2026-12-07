import { ImageResponse } from "next/og";
import { getGuide } from "@/lib/store";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const g = await getGuide((await params).slug);
  const name = (g?.app || "OAuth Guides").replace(/ \(.*\)/, "");
  const color = g?.difficulty === "easy" ? "#059669" : g?.difficulty === "medium" ? "#d97706" : "#dc2626";
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: "#fff", padding: 64, fontFamily: "sans-serif" }}>
        <div style={{ display: "flex", fontSize: 28, color: "#0038d8", letterSpacing: 6, textTransform: "uppercase" }}>OAuth setup guide</div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", fontSize: 96, fontWeight: 700, color: "#0a0a0a" }}>{name}</div>
          <div style={{ display: "flex", fontSize: 40, color: "#525252", marginTop: 12 }}>{g?.headline}</div>
        </div>
        {g && (
          <div style={{ display: "flex", gap: 24 }}>
            {[["Level", g.difficulty.toUpperCase(), color], ["Setup", g.quick.setup, "#0a0a0a"], ["Wait", g.quick.wait, "#0a0a0a"], ["Review", g.quick.review, "#0a0a0a"]].map(([k, v, c]) => (
              <div key={k} style={{ display: "flex", flexDirection: "column", padding: "20px 28px", border: "2px solid #e5e5e5", borderRadius: 24 }}>
                <div style={{ display: "flex", fontSize: 22, color: "#737373" }}>{k}</div>
                <div style={{ display: "flex", fontSize: 44, fontWeight: 700, color: c }}>{v}</div>
              </div>
            ))}
          </div>
        )}
      </div>
    ),
    size,
  );
}
