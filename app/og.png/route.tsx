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

// The dark tokens of DESIGN.md.
const BG = "#102529";
const TEXT = "#F2FBF9";
const TEXT_2 = "#B9D3CF";
const BORDER = "#214246";

// The sea lines of the icon, as on the site's pages.
const SEA_LINES =
  "data:image/svg+xml,%3Csvg%20xmlns%3D%27http%3A//www.w3.org/2000/svg%27%20viewBox%3D%270%200%20640%20560%27%20width%3D%27640%27%20height%3D%27560%27%20fill%3D%27none%27%20stroke%3D%27%234FD1C5%27%20stroke-opacity%3D%270.18%27%20stroke-width%3D%272%27%3E%3Cpath%20d%3D%27M734%2060C737%2070%20730%2087%20721%2095C711%20102%20689%20104%20676%20106C663%20109%20653%20108%20640%20109C627%20111%20611%20116%20598%20114C585%20111%20567%20103%20561%2094C554%2085%20557%2070%20559%2060C561%2050%20567%2041%20573%2031C580%2022%20586%2011%20597%205C608%20-0%20627%20-3%20640%20-1C653%200%20664%209%20675%2015C686%2021%20695%2025%20705%2032C715%2040%20732%2050%20734%2060Z%27/%3E%3Cpath%20d%3D%27M816%2060C821%2079%20809%20110%20791%20124C773%20139%20732%20142%20707%20146C682%20151%20664%20150%20640%20152C616%20154%20587%20165%20562%20160C537%20155%20504%20140%20492%20123C480%20106%20486%2079%20490%2060C493%2041%20504%2024%20515%207C527%20-10%20539%20-32%20560%20-42C581%20-53%20616%20-57%20640%20-54C664%20-51%20685%20-34%20705%20-24C726%20-14%20743%20-6%20762%208C780%2022%20811%2041%20816%2060Z%27/%3E%3Cpath%20d%3D%27M897%2060C905%2088%20887%20133%20861%20154C834%20175%20775%20179%20738%20186C702%20193%20675%20191%20640%20195C605%20198%20562%20214%20526%20207C490%20200%20442%20177%20424%20152C406%20128%20414%2088%20420%2060C425%2032%20440%207%20458%20-18C475%20-43%20493%20-75%20523%20-90C554%20-105%20605%20-112%20640%20-107C675%20-103%20706%20-78%20736%20-63C765%20-48%20791%20-37%20818%20-16C845%204%20890%2032%20897%2060Z%27/%3E%3Cpath%20d%3D%27M979%2060C988%2097%20965%20157%20931%20184C896%20212%20818%20217%20770%20226C721%20235%20687%20233%20640%20237C593%20242%20537%20262%20489%20253C442%20244%20379%20214%20355%20182C332%20150%20342%2097%20350%2060C357%2023%20377%20-10%20400%20-43C422%20-76%20446%20-118%20486%20-138C526%20-157%20593%20-166%20640%20-160C687%20-154%20727%20-122%20766%20-102C805%20-82%20839%20-67%20874%20-40C910%20-13%20970%2023%20979%2060Z%27/%3E%3Cpath%20d%3D%27M1061%2060C1072%20106%201044%20180%201001%20214C957%20249%20861%20255%20801%20266C741%20277%20698%20275%20640%20280C582%20286%20512%20311%20453%20300C394%20288%20316%20251%20287%20211C258%20171%20271%20106%20280%2060C289%2014%20314%20-27%20342%20-68C370%20-108%20399%20-161%20449%20-185C499%20-209%20582%20-221%20640%20-214C698%20-206%20748%20-166%20796%20-141C845%20-116%20887%20-98%20931%20-64C975%20-31%201049%2014%201061%2060Z%27/%3E%3Cpath%20d%3D%27M1142%2060C1156%20115%201122%20203%201070%20244C1019%20285%20904%20293%20832%20306C760%20319%20709%20316%20640%20323C571%20330%20487%20360%20417%20346C347%20332%20253%20288%20218%20240C184%20193%20199%20115%20210%2060C221%205%20250%20-44%20284%20-92C318%20-141%20353%20-204%20412%20-233C471%20-262%20571%20-275%20640%20-267C709%20-258%20769%20-209%20827%20-180C885%20-150%20935%20-128%20987%20-89C1040%20-49%201128%205%201142%2060Z%27/%3E%3Cpath%20d%3D%27M1224%2060C1240%20124%201201%20226%201140%20274C1080%20322%20947%20331%20863%20346C780%20362%20720%20358%20640%20366C560%20373%20462%20409%20381%20393C299%20377%20190%20325%20150%20270C110%20214%20128%20124%20140%2060C153%20-4%20187%20-60%20226%20-117C265%20-174%20306%20-246%20375%20-280C444%20-314%20560%20-330%20640%20-320C720%20-309%20790%20-253%20857%20-219C924%20-184%20983%20-159%201044%20-113C1105%20-66%201208%20-4%201224%2060Z%27/%3E%3C/svg%3E";

function Cross({ x, y }: { x: number; y: number }) {
  return (
    <div style={{ position: "absolute", left: x - 8, top: y - 8, width: 17, height: 17, display: "flex" }}>
      <div style={{ position: "absolute", left: 8, top: 0, width: 1, height: 17, background: "#2F5A5C" }} />
      <div style={{ position: "absolute", left: 0, top: 8, width: 17, height: 1, background: "#2F5A5C" }} />
    </div>
  );
}

export function GET() {
  const version = getVersion();
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: BG, position: "relative", fontFamily: "Geist" }}>
        {/* eslint-disable-next-line @next/next/no-img-element -- rendered to a PNG */}
        <img src={SEA_LINES} width={640} height={560} alt="" style={{ position: "absolute", right: 0, top: 0 }} />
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
            Your agent’s browser, too.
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
