import { readFile } from "node:fs/promises";
import path from "node:path";
import { ImageResponse } from "next/og";

export const runtime = "nodejs";
export const size = {
  width: 180,
  height: 180,
};
export const contentType = "image/png";

async function loadLogoDataUri(): Promise<string | null> {
  try {
    const filePath = path.join(process.cwd(), "public", "admin", "ieee-logo.png");
    const buffer = await readFile(filePath);
    return `data:image/png;base64,${buffer.toString("base64")}`;
  } catch {
    return null;
  }
}

export default async function AppleIcon() {
  const logoSrc = await loadLogoDataUri();

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background:
            "linear-gradient(135deg, #030b22 0%, #0a1f5c 62%, #1c4ed8 100%)",
          padding: "22px",
        }}
      >
        {logoSrc ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={logoSrc}
            alt="IEEE SVU SB"
            width={136}
            height={136}
            style={{
              width: "136px",
              height: "136px",
              objectFit: "contain",
            }}
          />
        ) : (
          <div
            style={{
              fontSize: "64px",
              fontWeight: 700,
              color: "#ffffff",
            }}
          >
            IS
          </div>
        )}
      </div>
    ),
    {
      ...size,
    }
  );
}

