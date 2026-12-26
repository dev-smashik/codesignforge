import { ImageResponse } from "next/og";
import { getBrandPrimary } from "@/lib/brand-colors-server";

export const alt = "Codesign Forge — Digital Product Design & Engineering";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const dynamic = "force-dynamic";

export default async function Image() {
  const primary = await getBrandPrimary();
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: "80px",
          background: "linear-gradient(135deg, #101010 0%, #1a1a1a 55%, #2b1409 100%)",
          color: "#ffffff",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "16px", marginBottom: "36px" }}>
          <div
            style={{
              width: "56px",
              height: "56px",
              borderRadius: "14px",
              background: primary,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: "32px",
              fontWeight: 700,
            }}
          >
            CF
          </div>
          <div style={{ fontSize: "30px", fontWeight: 600, letterSpacing: "-0.5px" }}>Codesign Forge</div>
        </div>
        <div style={{ fontSize: "64px", fontWeight: 700, lineHeight: 1.1, letterSpacing: "-1.5px", maxWidth: "900px" }}>
          Digital Product Design &amp; Engineering
        </div>
        <div style={{ fontSize: "26px", color: "#d4d4d4", marginTop: "28px", maxWidth: "820px", lineHeight: 1.4 }}>
          We partner with ambitious businesses to design, build, and scale exceptional digital products.
        </div>
      </div>
    ),
    { ...size },
  );
}
