import { readFileSync } from "node:fs";
import path from "node:path";

import { ImageResponse } from "next/og";

import { getVersion } from "@/lib/data";

// Served as /og.png (a real .png file in the static export, so hosts send image/png).
export const dynamic = "force-static";

const size = { width: 1200, height: 630 };

const fontDir = path.join(process.cwd(), "node_modules/geist/dist/fonts");
const font = (file: string) => readFileSync(path.join(fontDir, file));

const appIcon = `data:image/svg+xml;base64,${readFileSync(path.join(process.cwd(), "app/icon.svg")).toString("base64")}`;

// Native dark tokens (design-tokens-native).
const BG = "#252527";
const TEXT = "#F5F5F7";
const TEXT_2 = "#98989D";
const BORDER = "#38383A";

function Cross({ x, y }: { x: number; y: number }) {
  return (
    <div style={{ position: "absolute", left: x - 8, top: y - 8, width: 17, height: 17, display: "flex" }}>
      <div style={{ position: "absolute", left: 8, top: 0, width: 1, height: 17, background: "#555" }} />
      <div style={{ position: "absolute", left: 0, top: 8, width: 17, height: 1, background: "#555" }} />
    </div>
  );
}

export function GET() {
  const version = getVersion();
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: BG, position: "relative", fontFamily: "Geist" }}>
        <div style={{ position: "absolute", left: 80, top: 0, bottom: 0, width: 1, background: BORDER }} />
        <div style={{ position: "absolute", right: 80, top: 0, bottom: 0, width: 1, background: BORDER }} />
        <div style={{ position: "absolute", left: 0, right: 0, top: 96, height: 1, background: BORDER }} />
        <div style={{ position: "absolute", left: 0, right: 0, bottom: 96, height: 1, background: BORDER }} />
        <Cross x={80} y={96} />
        <Cross x={1120} y={96} />
        <Cross x={80} y={534} />
        <Cross x={1120} y={534} />
        <div style={{ position: "absolute", left: 128, top: 28, display: "flex", alignItems: "center", gap: 14, color: TEXT, fontSize: 30, fontWeight: 600 }}>
          {/* eslint-disable-next-line @next/next/no-img-element -- rendered to a PNG */}
          <img src={appIcon} width={44} height={44} alt="" />
          Island
        </div>
        <div style={{ position: "absolute", right: 128, top: 40, display: "flex", fontFamily: "Geist Mono", fontSize: 20, color: TEXT_2, border: `1px solid ${BORDER}`, borderRadius: 999, padding: "4px 14px" }}>
          v{version}
        </div>
        <div style={{ position: "absolute", left: 128, right: 128, top: 150, display: "flex", flexDirection: "column" }}>
          <div style={{ fontFamily: "Geist Mono", fontSize: 20, letterSpacing: 2, color: TEXT_2 }}>
            AN OPEN-SOURCE NATIVE BROWSER
          </div>
          <div style={{ marginTop: 28, fontSize: 84, fontWeight: 600, lineHeight: 1, letterSpacing: -4, color: TEXT }}>
            A calm browser, with an agent that shows its work.
          </div>
        </div>
        <div style={{ position: "absolute", left: 128, right: 128, bottom: 36, display: "flex", justifyContent: "space-between", fontFamily: "Geist Mono", fontSize: 20, color: TEXT_2 }}>
          <span>CEF · Reader · blocking · research · ACP agent · MCP tools</span>
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: "Geist", data: font("geist-sans/Geist-SemiBold.ttf"), weight: 600, style: "normal" },
        { name: "Geist Mono", data: font("geist-mono/GeistMono-Regular.ttf"), weight: 400, style: "normal" },
      ],
    },
  );
}
