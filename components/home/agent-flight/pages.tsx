// The six invented pages the agent reads. Drawings only: nothing here can be focused or followed.

import { ChevronDown, FileText, Globe } from "lucide-react";
import type { ReactNode } from "react";

import p from "./pages.module.css";

/** A fact the agent marks. */
function Fact({ children }: { children: ReactNode }) {
  return (
    <span className={p.fact} data-el="fact">
      <i data-el="mark" />
      {children}
    </span>
  );
}

function Nav({ name, items, Icon = Globe }: { name: string; items: string[]; Icon?: typeof Globe }) {
  return (
    <div className={p.nav}>
      <div className={p.logo}>
        <Icon />
        {name}
      </div>
      {items.map((item) => (
        <span key={item}>{item}</span>
      ))}
    </div>
  );
}

const Lines = ({ widths }: { widths: number[] }) => (
  <div className={p.lines}>
    {widths.map((w) => (
      <i key={w} style={{ width: `${w}%` }} />
    ))}
  </div>
);

function Head({ title, sub }: { title: string; sub: string }) {
  return (
    <>
      <p className={p.title}>{title}</p>
      <p className={p.sub}>{sub}</p>
    </>
  );
}

const Label = ({ children }: { children: ReactNode }) => <span className={p.label}>{children}</span>;

const TEMPERATURES = [14, 13, 15, 17, 22, 24, 26, 27, 25, 22, 19, 16];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function SeaPage() {
  return (
    <>
      <Nav name="seatemps" items={["Islands", "Months", "About"]} />
      <div className={p.body}>
        <Head title="Sea temperatures · May" sub="Norrholm, monthly averages at 1 m depth" />
        <div className={`${p.box} ${p.chart}`}>
          <div className={p.bars}>
            {TEMPERATURES.map((v, i) => (
              <div key={MONTHS[i]} className={i === 4 ? p.on : undefined} style={{ height: `${((v - 8) / 19) * 100}%` }}>
                <span>{v}°</span>
              </div>
            ))}
          </div>
          <div className={p.months}>
            {MONTHS.map((m) => (
              <div key={m}>
                {m[0]}
                <span className={p.roomy}>{m.slice(1)}</span>
              </div>
            ))}
          </div>
        </div>
        <div className={p.stats}>
          <div>
            <Label>May average</Label>
            <div className={p.big}>
              <Fact>22 °C</Fact>
            </div>
          </div>
          <div>
            <Label>Range in May</Label>
            <div className={p.mid}>20–23 °C</div>
          </div>
          <div className={p.roomy}>
            <Label>Swimming</Label>
            <div className={p.mid}>Comfortable</div>
          </div>
        </div>
        <div className={`${p.box} ${p.compare}`}>
          <table>
            <tbody>
              <tr>
                <th>Also in May</th>
                <th>Sea</th>
                <th>Trend</th>
              </tr>
              <tr>
                <td>Vela</td>
                <td>19 °C</td>
                <td>cool</td>
              </tr>
              <tr>
                <td>Santa Bruma</td>
                <td>24 °C</td>
                <td>warm</td>
              </tr>
            </tbody>
          </table>
        </div>
        <Lines widths={[92, 86, 64]} />
      </div>
    </>
  );
}

const RAIN = [6, 17, 26];
const Sun = () => (
  <svg viewBox="0 0 16 16" className={p.sun}>
    <circle cx="8" cy="8" r="3" />
    <path d="M8 1.5v1.8M8 12.700v1.8M1.5 8h1.8M12.700 8h1.8M3.4 3.4l1.3 1.3M11.3 11.3l1.3 1.3M12.6 3.4l-1.3 1.3M4.7 11.3l-1.3 1.3" />
  </svg>
);
const Drop = () => (
  <svg viewBox="0 0 16 16" className={p.drop}>
    <path d="M8 2c2.5 3.2 4 5.4 4 7.5a4 4 0 0 1-8 0C4 7.4 5.5 5.2 8 2z" />
  </svg>
);

function RainPage() {
  return (
    <>
      <Nav name="islandweather" items={["Forecast", "Climate", "Maps"]} />
      <div className={p.body}>
        <Head title="Rain and wind" sub="Norrholm in May, ten-year average" />
        <div className={p.weather}>
          <div className={p.calendar}>
            {["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"].map((d) => (
              <b key={d}>{d}</b>
            ))}
            <span />
            <span />
            {Array.from({ length: 31 }, (_, i) => i + 1).map((day) => (
              <div key={day} className={RAIN.includes(day) ? p.rain : day > 26 ? p.roomy : undefined}>
                {day}
                {RAIN.includes(day) ? <Drop /> : <Sun />}
              </div>
            ))}
          </div>
          <div className={p.side}>
            <div>
              <Label>Rain in May</Label>
              <div className={p.big}>
                <Fact>3 rainy days</Fact>
              </div>
            </div>
            <div>
              <Label>Dry days</Label>
              <div className={p.mid}>28 of 31</div>
            </div>
            <div>
              <Label>Wind</Label>
              <div className={p.mid}>12 km/h, light</div>
            </div>
            <div>
              <Label>Sunshine</Label>
              <div className={p.mid}>9 hours a day</div>
            </div>
          </div>
        </div>
        <Lines widths={[80, 66]} />
      </div>
    </>
  );
}

const FARES = [
  { stops: "direct", time: "07:30 → 10:05", long: "2 h 35 min", days: "Sat to Sat" },
  { stops: "1 stop", time: "11:20 → 16:10", long: "4 h 50 min", days: "Sat to Sat" },
  { stops: "direct", time: "18:00 → 20:35", long: "2 h 35 min", days: "Fri to Fri" },
];

function Fares({ prices, may = false }: { prices: string[]; may?: boolean }) {
  return (
    <div className={may ? p.fares + " " + p.mayFares : p.fares} data-el={may ? "may-fares" : "april-fares"}>
      <Label>{may ? "May fares · 9 to 16 May" : "April fares"}</Label>
      {FARES.map((f, i) => (
        <div key={f.time} className={may && i === 0 ? `${p.fare} ${p.best}` : p.fare}>
          <div>
            <div className={p.time}>{f.time}</div>
            <div className={p.muted}>{may ? `${f.stops} · return` : f.stops}</div>
          </div>
          <div className={p.duration}>
            <div>{f.long}</div>
            <div className={p.muted}>{f.days}</div>
          </div>
          <div className={p.price}>{may && i === 0 ? <Fact>{prices[i]}</Fact> : prices[i]}</div>
        </div>
      ))}
    </div>
  );
}

function FarePage() {
  return (
    <>
      <Nav name="farefinder" items={["Flights", "Deals", "Help"]} />
      <div className={p.body}>
        <Head title="Flights to Norrholm" sub="Return fares, 1 adult" />
        <div className={`${p.box} ${p.form}`}>
          <div className={`${p.field} ${p.roomy}`}>
            <small>From</small>
            <b>Home</b>
          </div>
          <div className={p.field}>
            <small>To</small>
            <b>Norrholm</b>
          </div>
          <div className={p.field} data-el="month-field">
            <small>Month</small>
            <b data-el="month">April</b>
            <ChevronDown />
            <div className={p.menu} data-el="menu">
              <div data-el="april">April</div>
              <div data-el="may">May</div>
              <div>June</div>
            </div>
          </div>
          <span className={p.search} data-el="search">
            Search flights in April
          </span>
        </div>
        <div className={p.results}>
          <Fares prices={["$405", "$440", "$468"]} />
          <Fares prices={["$312 return", "$348", "$397"]} may />
        </div>
        <p className={p.other}>Other islands in May: Vela from $455 · Santa Bruma from $520</p>
        <Lines widths={[70, 52]} />
      </div>
    </>
  );
}

function FerryPage() {
  return (
    <>
      <Nav name="ferries" items={["Routes", "Tickets", "Alerts"]} />
      <div className={p.body}>
        <Head title="Ferry timetable" sub="Airport pier to the island, May" />
        <div className={p.route}>
          <span>Mainland Pier</span>
          <i />
          <span>Norrholm Harbour</span>
        </div>
        <div className={`${p.box} ${p.timetable}`}>
          <table>
            <tbody>
              <tr>
                <th>Departs</th>
                <th>Arrives</th>
                <th className={p.roomy}>Days</th>
              </tr>
              <tr>
                <td>09:10</td>
                <td>09:50</td>
                <td className={p.roomy}>Daily</td>
              </tr>
              <tr>
                <td>17:40</td>
                <td>18:20</td>
                <td className={p.roomy}>Daily</td>
              </tr>
            </tbody>
          </table>
        </div>
        <div className={p.crossing}>
          <Label>Crossing time</Label>
          <div className={p.big}>
            <Fact>40 min, twice a day</Fact>
          </div>
        </div>
        <p className={p.sub}>Adult single $9. Bikes travel free.</p>
        <Lines widths={[88, 74, 81, 60]} />
      </div>
    </>
  );
}

function RoomPhoto() {
  return (
    <svg viewBox="0 0 760 250" preserveAspectRatio="xMidYMid slice" className={p.drawing}>
      <rect width="760" height="250" className={p.sky} />
      <circle cx="610" cy="62" r="30" className={p.sunDisc} />
      <path d="M330 150C400 92 470 80 540 112S690 112 760 130V150z" className={p.hill} />
      <rect y="150" width="760" height="100" className={p.water} />
      <path d="M420 176h120M600 196h90M470 222h150" className={p.wave} />
      <path d="M0 176C90 160 210 168 330 250H0z" className={p.sand} />
      <path d="M56 190V106l72-42 72 42v84z" className={p.wall} />
      <path d="M46 112l82-50 82 50" className={p.roof} />
      <path d="M80 122h34v34H80zM142 122h34v68h-34z" className={p.opening} />
      <path d="M97 122v34M80 139h34" className={p.frame} />
    </svg>
  );
}

function RoomPage() {
  return (
    <>
      <Nav name="smallstays" items={["Rooms", "Hosts", "Saved"]} />
      <div className={p.body}>
        <div className={p.photo}>
          <RoomPhoto />
        </div>
        <div className={p.room}>
          <div>
            <Head title="Harbour Room" sub="Private room · 2 guests · 6 min from the ferry" />
            <div className={`${p.amenities} ${p.roomy}`}>
              {["Sea view", "Quiet street", "Breakfast", "Wi-Fi"].map((a) => (
                <span key={a}>{a}</span>
              ))}
            </div>
          </div>
          <div className={`${p.box} ${p.stay}`}>
            <Label>9 to 16 May</Label>
            <div className={p.big}>
              <Fact>$96</Fact>
            </div>
            <p className={p.muted}>a night, taxes included</p>
            <span className={`${p.dates} ${p.roomy}`}>See dates</span>
          </div>
        </div>
        <p className={p.other}>Similar stays: Vela $110 · Santa Bruma $140 a night</p>
        <Lines widths={[84, 70, 62]} />
      </div>
    </>
  );
}

function ArticlePage() {
  return (
    <>
      <Nav name="travelnotes" items={["Islands", "Essays", "Subscribe"]} Icon={FileText} />
      <div className={`${p.body} ${p.article}`}>
        <Head title="Is Norrholm crowded?" sub="By Ines Marlow · 6 min read" />
        <p>July is another island: every bench by the harbour is taken and the ferry queue reaches the bakery.</p>
        <p>Spring is different. The cafés open late, the paths are empty and the water is already warm enough.</p>
        <p className={p.pull}>
          <Fact>In May you share the beach with gulls.</Fact>
        </p>
        <p>Vela fills up at weekends; Santa Bruma stays busy all month.</p>
        <div className={p.picture}>
          <svg viewBox="0 0 600 130" preserveAspectRatio="xMidYMid slice" className={p.drawing}>
            <rect width="600" height="130" className={p.sky} />
            <rect y="62" width="600" height="68" className={p.water} />
            <path d="M0 92C150 70 330 82 600 130H0z" className={p.sand} />
            <path d="M360 36q10-10 18 0 8-10 18 0M430 52q8-8 14 0 6-8 14 0M300 54q7-7 12 0 5-7 12 0" className={p.gulls} />
            <path d="M150 90l5 18M135 90a20 12 0 0 1 40 0z" className={p.roof} />
          </svg>
        </div>
        <Lines widths={[90, 78]} />
      </div>
    </>
  );
}

/** In the order of PAGES in story.ts. */
export const PAGE_BODIES = [SeaPage, RainPage, FarePage, FerryPage, RoomPage, ArticlePage];
