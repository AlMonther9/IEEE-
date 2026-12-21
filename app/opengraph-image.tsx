import { readFile } from "node:fs/promises";
import path from "node:path";
import { ImageResponse } from "next/og";

export const runtime = "nodejs";
export const alt = "IEEE SVU SB | South Valley University Student Branch";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

async function loadEmblemDataUri(): Promise<string | null> {
  try {
    const filePath = path.join(process.cwd(), "public", "images", "og-emblem.jpg");
    const buffer = await readFile(filePath);
    return `data:image/jpeg;base64,${buffer.toString("base64")}`;
  } catch {
    return null;
  }
}

export default async function OpenGraphImage() {
  const emblemSrc = await loadEmblemDataUri();

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "64px 72px",
          background:
            "linear-gradient(135deg, #020612 0%, #06122E 52%, #081A46 100%)",
          color: "#FFFFFF",
          fontFamily: "sans-serif",
          position: "relative",
        }}
      >
        {/* Subtle top hairline accent */}
        <div
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            height: "4px",
            background:
              "linear-gradient(90deg, #0044EB 0%, #3B82F6 50%, rgba(0, 68, 235, 0) 100%)",
          }}
        />

        {/* Left copy block */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            width: "600px",
            height: "100%",
            paddingRight: "32px",
          }}
        >
          {/* Eyebrow with side line (no pill badge) */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "14px",
              fontSize: "18px",
              letterSpacing: "0.18em",
              textTransform: "uppercase",
              color: "#7FA6FF",
              fontWeight: 600,
            }}
          >
            <div
              style={{
                width: "36px",
                height: "2px",
                backgroundColor: "#3B82F6",
              }}
            />
            <span>IEEE EGYPT SECTION · SINCE 2013</span>
          </div>

          {/* Main heading & tagline */}
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "20px",
            }}
          >
            <div
              style={{
                fontSize: "58px",
                fontWeight: 700,
                lineHeight: 1.08,
                letterSpacing: "-0.02em",
                color: "#FFFFFF",
              }}
            >
              IEEE SVU Student Branch
            </div>
            <div
              style={{
                fontSize: "24px",
                lineHeight: 1.45,
                color: "rgba(255, 255, 255, 0.74)",
                fontWeight: 400,
              }}
            >
              Empowering future engineers at South Valley University through
              workshops, hackathons, and a thriving technical community.
            </div>
          </div>

          {/* Footer domain */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              paddingTop: "24px",
              borderTop: "1px solid rgba(255, 255, 255, 0.14)",
              fontSize: "22px",
              color: "#93C5FD",
              fontWeight: 600,
              letterSpacing: "0.02em",
            }}
          >
            <span>ieee-svu-sb.org</span>
            <span
              style={{
                fontSize: "17px",
                color: "rgba(255, 255, 255, 0.55)",
                fontWeight: 400,
              }}
            >
              Qena, Egypt
            </span>
          </div>
        </div>

        {/* Right official emblem card */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            width: "440px",
            height: "440px",
            borderRadius: "28px",
            overflow: "hidden",
            border: "1px solid rgba(147, 197, 253, 0.22)",
            boxShadow: "0 24px 64px rgba(0, 0, 0, 0.45)",
            backgroundColor: "#030B22",
          }}
        >
          {emblemSrc ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={emblemSrc}
              alt="IEEE SVU SB"
              width={440}
              height={440}
              style={{
                width: "440px",
                height: "440px",
                objectFit: "cover",
              }}
            />
          ) : (
            <div
              style={{
                fontSize: "48px",
                fontWeight: 700,
                color: "#FFFFFF",
              }}
            >
              IEEE SVU SB
            </div>
          )}
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}

