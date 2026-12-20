/** Publication dates refer to the linked source. The period measured can end earlier. */
export interface RockstarWatchItem {
  id: string;
  category: "GTA VI" | "GTA Online" | "GTA+" | "Rockstar" | "Take-Two";
  status: "Reported" | "Estimate" | "Announced" | "Outlook";
  date: string;
  title: string;
  value: string;
  label: string;
  detail: string;
  source: string;
  url: string;
}

export const watchAsOf = "2026-12-19";

const launchReport = "https://www.take2games.com/ir/news/grand-theft-auto-vi-shatters-entertainment-box-office-records";
const q2Remarks = "https://ir.take2games.com/static-files/a45ff316-72c4-4255-b123-aace2e41ad1a";
const q2Slides = "https://ir.take2games.com/static-files/c4c4f7f0-6a7c-4159-b97f-089a76580c38";
const alineaReview = "https://alineaanalytics.substack.com/p/insights-from-our-pc-and-console";

/** Cumulative sell-through estimates, in copies and USD. Never sum the rows.
 * aboveGross marks a lower bound. Dates indicate when each linked report appeared.
 * The year-end review gives no precise cutoff, so keep that window approximate.
 */
export const viSalesEstimates = [
  {
    id: "vi-weekend",
    date: "2026-11-23",
    period: "First 4 days",
    copies: 44_900_000,
    grossUsd: 4_000_000_000,
    aboveGross: true,
    url: "https://alineaanalytics.substack.com/p/gta-6-sells-449m-copies-makes-40b",
    title: "PlayStation leads the opening weekend",
    detail: "Alinea puts PS5 at 33.7 million copies and Xbox at 11.2 million. The estimate excludes unsold stock."
  },
  {
    id: "vi-week",
    date: "2026-11-27",
    period: "First week",
    copies: 53_000_000,
    grossUsd: 4_700_000_000,
    aboveGross: false,
    url: "https://alineaanalytics.substack.com/p/grand-theft-auto-6-a-week-in",
    title: "GTA VI passes 50 million in a week",
    detail: "Alinea estimates that PS5 accounted for 75.7% of copies sold to players and Xbox accounted for 24.3%."
  },
  {
    id: "vi-dec-14",
    date: "2026-12-16",
    period: "By Dec 14",
    copies: 61_400_000,
    grossUsd: 5_400_000_000,
    aboveGross: false,
    url: "https://www.vice.com/en/article/gta-6-sales-so-far-december-2026/",
    title: "How do PS5 and Xbox compare?",
    detail: "Alinea’s December 14 snapshot puts PS5 at 46.8 million copies and Xbox at 14.6 million. That gives PS5 just over three quarters of sales."
  },
  {
    id: "vi-month",
    date: "2026-12-18",
    period: "Under a month",
    copies: 61_800_000,
    grossUsd: 5_400_000_000,
    aboveGross: true,
    url: alineaReview,
    title: "How many copies has GTA VI sold?",
    detail: "Alinea estimates that sales to players passed 60 million in 21 days. Take-Two has yet to publish a post-launch unit total."
  }
];

const estimatedSales: RockstarWatchItem[] = viSalesEstimates.map(
  ({ id, date, period, copies, grossUsd, aboveGross, url, title, detail }) => ({
    id,
    category: "GTA VI",
    status: "Estimate",
    date,
    title,
    value: `${copies / 1_000_000}M`,
    label: `${period} · estimated copies sold`,
    detail: `${detail} Estimated gross sales reached $${(grossUsd / 1_000_000_000).toFixed(1)}B${aboveGross ? "+" : ""}.`,
    source: id === "vi-dec-14" ? "Alinea via VICE" : "Alinea Analytics",
    url
  })
);

// Keep contextual metrics (members, spending, chart positions and guidance) apart from
// title-level sales. News about the existing GTA Online does not date a GTA VI launch.
const reports: RockstarWatchItem[] = [
  {
    id: "playstation-audience",
    category: "Rockstar",
    status: "Estimate",
    date: "2026-12-18",
    title: "Two GTA games in PlayStation’s top five",
    value: "43.7M",
    label: "GTA VI peak monthly players",
    detail: "Alinea estimates that GTA V also reached 24.2 million PlayStation players in its busiest month of 2026. Players can appear in both counts.",
    source: "Alinea Analytics",
    url: alineaReview
  },
  {
    id: "vi-us-launch",
    category: "GTA VI",
    status: "Reported",
    date: "2026-12-17",
    title: "A record US debut for GTA VI",
    value: "#1",
    label: "US game sales by dollars",
    detail: "Circana placed GTA VI first for November and for the year through November. GTA V climbed from 18th to ninth on the monthly chart.",
    source: "Circana",
    url: "https://www.circana.com/post/top-10-video-games"
  },
  {
    id: "plus-winter",
    category: "GTA+",
    status: "Announced",
    date: "2026-12-10",
    title: "NBA 2K27 joins the GTA+ library",
    value: "Jan 15",
    label: "2027 · play window ends",
    detail: "Members on PS5 and Xbox Series X|S can play NBA 2K27 with an active NBA 2K account. The holiday lineup also includes a Benefactor LRC GT in GTA Online.",
    source: "Rockstar Games",
    url: "https://www.rockstargames.com/newswire/article/517818k95a4k58/gta-members-can-claim-a-supercar-and-more-in-gta-online"
  },
  {
    id: "vi-ps5-charts",
    category: "GTA VI",
    status: "Reported",
    date: "2026-12-07",
    title: "GTA VI tops both PS5 download charts",
    value: "#1",
    label: "November PS5 downloads",
    detail: "GTA VI led the US and Canada chart and the EU chart. GTA V held tenth and sixth place respectively. Sony publishes ranks without download counts.",
    source: "PlayStation",
    url: "https://blog.playstation.com/2026/12/07/playstation-store-november-2026s-top-downloads/"
  },
  {
    id: "online-holidays",
    category: "GTA Online",
    status: "Announced",
    date: "2026-12-03",
    title: "Snow returns to Los Santos",
    value: "Jan 6",
    label: "2027 · holiday event ends",
    detail: "From December 17 to January 6, claim the Maibatsu MonstroCiti at Southern San Andreas Super Autos. Yeti Hunt and the Weazel Plaza Shootout also return.",
    source: "Rockstar Games",
    url: "https://www.rockstargames.com/newswire/article/5175ak3855oa57/enjoy-the-holidays-in-gta-online-with-a-free-maibatsu-monstrociti"
  },
  {
    id: "red-dead-winter",
    category: "Rockstar",
    status: "Announced",
    date: "2026-12-01",
    title: "Red Dead Online heads into winter",
    value: "Jan 4",
    label: "2027 · reward window ends",
    detail: "Play between December 8 and January 4 to collect the Winter Evans Repeater variant. The seasonal defense mode A Merry Call to Arms returns, too.",
    source: "Rockstar Games",
    url: "https://www.rockstargames.com/newswire/article/9k2o48o43ao341/celebrate-the-holiday-season-with-a-merry-call-to-arms-in-red-dead-onl"
  },
  {
    id: "vi-day-one",
    category: "GTA VI",
    status: "Reported",
    date: "2026-11-20",
    title: "GTA VI sets a launch record",
    value: "$3.79B",
    label: "Day-one retail sales",
    detail: "Rockstar’s worldwide estimate covers retail sales through the end of November 19. Storefronts and retailers keep a share of that spending.",
    source: "Take-Two",
    url: launchReport
  },
  {
    id: "vi-presales",
    category: "GTA VI",
    status: "Reported",
    date: "2026-11-20",
    title: "Millions bought GTA VI before launch",
    value: "32.5M",
    label: "Pre-release copies",
    detail: "Rockstar counted units sold before release across both console platforms. These copies are already part of cumulative sales estimates.",
    source: "Take-Two",
    url: launchReport
  },
  {
    id: "vi-launch",
    category: "GTA VI",
    status: "Reported",
    date: "2026-11-19",
    title: "Jason and Lucia arrive in Leonida",
    value: "Nov 19",
    label: "2026 · console launch",
    detail: "Rockstar released Grand Theft Auto VI on PlayStation 5 and Xbox Series X|S. The launch announcement gave no date for a PC edition or multiplayer.",
    source: "Take-Two",
    url: "https://www.take2games.com/ir/news/grand-theft-auto-vi-now-available"
  },
  {
    id: "online-support",
    category: "GTA Online",
    status: "Announced",
    date: "2026-11-09",
    title: "What’s next for GTA Online?",
    value: "Ongoing",
    label: "Los Santos updates",
    detail: "Take-Two says Rockstar will keep adding content and events to the existing GTA Online. A launch date for GTA VI multiplayer remains unconfirmed.",
    source: "Take-Two",
    url: `${q2Remarks}#page=2`
  },
  {
    id: "plus-members",
    category: "GTA+",
    status: "Reported",
    date: "2026-11-09",
    title: "GTA+ membership keeps growing",
    value: "10%+",
    label: "Average monthly member growth",
    detail: "Take-Two reported double-digit growth for the quarter ended September 30, 2026, when The Kortz Center Heist launched. It gave no exact growth rate or member count.",
    source: "Take-Two",
    url: `${q2Remarks}#page=2`
  },
  {
    id: "gta-spending-q2",
    category: "Take-Two",
    status: "Reported",
    date: "2026-11-09",
    title: "Players spent more across GTA",
    value: "10%+",
    label: "GTA recurring spending growth",
    detail: "For July through September 2026, Take-Two reported double-digit growth in recurring spending across the GTA series. It gave no separate figure for GTA Online.",
    source: "Take-Two",
    url: `${q2Remarks}#page=2`
  },
  {
    id: "rockstar-fy27",
    category: "Rockstar",
    status: "Outlook",
    date: "2026-11-09",
    title: "Rockstar could lead Take-Two this year",
    value: "≈37%",
    label: "Share of FY2027 net bookings",
    detail: "Before GTA VI launched, Take-Two projected Rockstar would account for about 37% of its annual net bookings, ahead of Zynga at 34% and 2K at 29%.",
    source: "Take-Two",
    url: `${q2Remarks}#page=6`
  },
  {
    id: "take-two-fy27",
    category: "Take-Two",
    status: "Outlook",
    date: "2026-11-09",
    title: "The publisher’s pre-launch forecast",
    value: "$8–8.2B",
    label: "FY2027 net bookings",
    detail: "Take-Two’s forecast for the year ending March 2027 covers all its labels. Net bookings measure digital sales, shipments to retailers and other business such as licensing.",
    source: "Take-Two",
    url: "https://www.take2games.com/ir/news/take-two-interactive-software-inc-reports-results-fiscal-4"
  },
  {
    id: "gta-share",
    category: "Take-Two",
    status: "Reported",
    date: "2026-11-09",
    title: "How much did GTA contribute before VI?",
    value: "12.6%",
    label: "Share of Take-Two net revenue",
    detail: "GTA products accounted for about one dollar in eight of the publisher’s net revenue from April through September 2026. The period ended before GTA VI launched.",
    source: "Take-Two",
    url: "https://ir.take2games.com/static-files/5b647760-5334-4d39-a776-69bfc3a04c8e#page=23"
  },
  {
    id: "gta-series",
    category: "Rockstar",
    status: "Reported",
    date: "2026-11-09",
    title: "GTA V accounted for almost half the series",
    value: "≈480M",
    label: "GTA series units before VI",
    detail: "Take-Two put the series at nearly 480 million copies and GTA V alone at nearly 235 million. This snapshot predates the launch of GTA VI.",
    source: "Take-Two",
    url: `${q2Slides}#page=11`
  },
  {
    id: "max-payne-remake",
    category: "Rockstar",
    status: "Announced",
    date: "2026-11-03",
    title: "Max Payne 1 & 2 remake moves ahead",
    value: "In progress",
    label: "Full production",
    detail: "Remedy lists the remake in full production with Rockstar Games as publisher. Its quarterly update gives no release date.",
    source: "Remedy Entertainment",
    url: "https://investors.remedygames.com/files/documents/remedy-q3-2026-business-review.pdf#page=6"
  },
  {
    id: "gta-spending-q1",
    category: "Take-Two",
    status: "Reported",
    date: "2026-08-07",
    title: "GTA beats Take-Two’s expectations",
    value: "+3%",
    label: "GTA recurring spending growth",
    detail: "From April through June 2026, spending on extras across the series rose 3% year over year. Take-Two singled out Rockstar’s Mission Creator for letting players build their own missions.",
    source: "Take-Two",
    url: "https://ir.take2games.com/static-files/d790e168-8982-4ac3-ac06-9af093d9cb3c#page=2"
  },
  {
    id: "online-fy26",
    category: "GTA Online",
    status: "Reported",
    date: "2026-05-21",
    title: "Spending grew in Los Santos",
    value: "+6%",
    label: "FY2026 recurring spending",
    detail: "GTA Online players spent 6% more on extras in the year ended March 31, 2026. Spending rose 5% in the final quarter compared with the same quarter a year earlier.",
    source: "Take-Two",
    url: "https://ir.take2games.com/static-files/8cd3f86a-d4bd-4818-84c7-2187bf7bbf41#page=5"
  },
  {
    id: "online-safehouse",
    category: "GTA Online",
    status: "Reported",
    date: "2026-02-03",
    title: "Michael’s return brings a spending surge",
    value: "+27%",
    label: "Quarterly recurring spending",
    detail: "GTA Online spending on extras jumped 27% year over year in the quarter ended December 2025. Take-Two credited A Safehouse in the Hills, which added mansions and brought back Michael De Santa.",
    source: "Take-Two",
    url: "https://ir.take2games.com/static-files/032e3067-32cd-4c82-b4dd-2bd20a153a6a#page=3"
  }
];

export const rockstarWatch: RockstarWatchItem[] = [...estimatedSales, ...reports].sort(
  (a, b) => b.date.localeCompare(a.date)
);
