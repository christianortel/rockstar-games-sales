/**
 * Each record is a cumulative observation. Compare the same metric, territory
 * and window only. Early reports have different cutoffs, given in windowLabel.
 * reportedOn dates the source, which may describe an earlier measurement.
 */
export interface LaunchRecord {
  gameId: string;
  title: string;
  year: number;
  metric: "retail_usd" | "sold_through" | "shipped";
  /** Nominal consumer spend in millions of USD, or millions of copies. */
  valueM: number;
  qualifier: "over" | "about" | "reported" | "nearly";
  window: "pre_release" | "day_one" | "three_days" | "first_week" | "early_report";
  windowLabel: string;
  territory: "Worldwide" | "United Kingdom" | "United States" | "France" | "Spain" | "Japan";
  reportedOn: string;
  sourceName: string;
  sourceUrl: string;
  note: string;
}

const vi = { gameId: "gta_vi", title: "Grand Theft Auto VI", year: 2026 };
const v = { gameId: "gta_v", title: "Grand Theft Auto V", year: 2013 };
const iv = { gameId: "gta_iv", title: "Grand Theft Auto IV", year: 2008 };
const vice = { gameId: "vice_city", title: "Grand Theft Auto: Vice City", year: 2002 };
const sanAndreas = { gameId: "san_andreas", title: "Grand Theft Auto: San Andreas", year: 2004 };
const rdr2 = { gameId: "red_dead_redemption_2", title: "Red Dead Redemption 2", year: 2018 };
const rdr = { gameId: "red_dead_redemption", title: "Red Dead Redemption", year: 2010 };
const laNoire = { gameId: "la_noire", title: "L.A. Noire", year: 2011 };
const maxPayne = { gameId: "max_payne_3", title: "Max Payne 3", year: 2012 };

const viLaunch = {
  ...vi,
  reportedOn: "2026-11-20",
  sourceName: "Rockstar Games via Take-Two",
  sourceUrl: "https://www.take2games.com/ir/news/grand-theft-auto-vi-shatters-entertainment-box-office-records"
};
const ivLaunch = {
  ...iv,
  reportedOn: "2008-05-07",
  sourceName: "Take-Two · GTA IV launch",
  sourceUrl: "https://ir.take2games.com/static-files/5baba02b-007b-41f7-bcaf-1ee583ce9e4c#page=1"
};
const ivMay = {
  ...iv,
  windowLabel: "Through May 31, 2008",
  reportedOn: "2008-06-05",
  sourceName: "Take-Two · Q2 FY2008",
  sourceUrl: "https://ir.take2games.com/static-files/9c57ec26-702e-4547-b470-6085548e059f#page=2"
};
const mayNpd = {
  reportedOn: "2012-06-15",
  sourceName: "NPD via Shacknews",
  sourceUrl: "https://www.shacknews.com/article/74374/max-payne-3-sells-440k-in-debut-month-called-a"
};

export const launchRecords: LaunchRecord[] = [
  // Worldwide retail dollars. A stated threshold is not an exact amount.
  {
    ...viLaunch,
    metric: "retail_usd", valueM: 3790, qualifier: "reported",
    window: "day_one", windowLabel: "Day one", territory: "Worldwide",
    note: "Rockstar estimates consumer spending through the end of November 19, 2026, worldwide."
  },
  {
    ...v,
    metric: "retail_usd", valueM: 800, qualifier: "over",
    window: "day_one", windowLabel: "Day one", territory: "Worldwide",
    reportedOn: "2013-09-18",
    sourceName: "Take-Two · GTA V opening day",
    sourceUrl: "https://ir.take2games.com/node/16181/pdf#page=1",
    note: "Take-Two’s first 24 hours exclude Brazil and Japan, where the game launched later."
  },
  {
    ...ivLaunch,
    metric: "retail_usd", valueM: 310, qualifier: "about",
    window: "day_one", windowLabel: "Day one", territory: "Worldwide",
    note: "Take-Two put the opening day’s retail value at about $310 million across Xbox 360 and PS3."
  },
  {
    ...v,
    metric: "retail_usd", valueM: 1000, qualifier: "over",
    window: "three_days", windowLabel: "First three days", territory: "Worldwide",
    reportedOn: "2013-09-20",
    sourceName: "Take-Two · GTA V opening three days",
    sourceUrl: "https://ir.take2games.com/node/16191/pdf#page=1",
    note: "GTA V crossed $1 billion in its first three days. This total includes launch day."
  },
  {
    ...rdr2,
    metric: "retail_usd", valueM: 725, qualifier: "over",
    window: "three_days", windowLabel: "First three days", territory: "Worldwide",
    reportedOn: "2018-10-30",
    sourceName: "Rockstar Games · RDR2 opening weekend",
    sourceUrl: "https://ir.take2games.com/static-files/34ba1c04-3c7e-4a31-be6b-c0d69a84c5fb#page=1",
    note: "RDR2 opened on a Friday. Its first three days cover the entire opening weekend."
  },
  {
    ...ivLaunch,
    metric: "retail_usd", valueM: 500, qualifier: "over",
    window: "first_week", windowLabel: "First week", territory: "Worldwide",
    note: "Take-Two estimated the retail value of the first week’s six million copies."
  },

  // Consumer copies. Pre-release orders are a separate window from launch day.
  {
    ...viLaunch,
    metric: "sold_through", valueM: 32.5, qualifier: "reported",
    window: "pre_release", windowLabel: "Before release", territory: "Worldwide",
    note: "Rockstar reported 32.5 million copies sold before launch. The release gives no day-one unit total."
  },
  {
    ...v,
    metric: "sold_through", valueM: 11.21, qualifier: "reported",
    window: "day_one", windowLabel: "Day one", territory: "Worldwide",
    reportedOn: "2013-10-08",
    sourceName: "Guinness World Records",
    sourceUrl: "https://www.guinnessworldrecords.com/news/2013/10/confirmed-grand-theft--auto-breaks-six-sales-world-records-51900",
    note: "Guinness counted 11.21 million copies in the first 24 hours on Xbox 360 and PS3."
  },
  {
    ...ivLaunch,
    metric: "sold_through", valueM: 3.6, qualifier: "about",
    window: "day_one", windowLabel: "Day one", territory: "Worldwide",
    note: "About 3.6 million copies reached players on April 29, 2008."
  },
  {
    ...ivLaunch,
    metric: "sold_through", valueM: 6, qualifier: "about",
    window: "first_week", windowLabel: "First week", territory: "Worldwide",
    note: "The first week’s six million copies include sales on release day."
  },
  {
    ...ivMay,
    metric: "sold_through", valueM: 8.5, qualifier: "about",
    window: "early_report", territory: "Worldwide",
    note: "Take-Two counted about 8.5 million consumer purchases against over 11 million copies shipped by the same date."
  },

  // Sell-in is measured at different reporting dates, never a common opening week.
  {
    ...rdr2,
    metric: "shipped", valueM: 17, qualifier: "over",
    window: "early_report", windowLabel: "Through Nov 7, 2018", territory: "Worldwide",
    reportedOn: "2018-11-07",
    sourceName: "Take-Two · Q2 FY2019",
    sourceUrl: "https://ir.take2games.com/static-files/fafffcb2-1621-4727-8e0a-0f207a5fdd17#page=3",
    note: "RDR2 shipped more in eight days than the first Redemption did in eight years. The 17 million milestone came in the November 7 update."
  },
  {
    ...v,
    metric: "shipped", valueM: 29, qualifier: "nearly",
    window: "early_report", windowLabel: "Through Oct 29, 2013", territory: "Worldwide",
    reportedOn: "2013-10-29",
    sourceName: "Take-Two · Q2 FY2014",
    sourceUrl: "https://ir.take2games.com/static-files/89147540-5f6a-4c86-bdd6-caeae6ea799a#page=2",
    note: "GTA V passed GTA IV’s lifetime console shipments in under six weeks."
  },
  {
    ...maxPayne,
    metric: "shipped", valueM: 3, qualifier: "about",
    window: "early_report", windowLabel: "Console launch, May 2012", territory: "Worldwide",
    reportedOn: "2012-05-22",
    sourceName: "Take-Two · FY2012 results",
    sourceUrl: "https://ir.take2games.com/static-files/cf5400a3-56a5-4060-8095-ed7fce00a513#page=4",
    note: "The initial shipment covered Xbox 360 and PS3. The PC version followed in June."
  },
  {
    ...laNoire,
    metric: "shipped", valueM: 4, qualifier: "about",
    window: "early_report", windowLabel: "Through Jun 23, 2011", territory: "Worldwide",
    reportedOn: "2011-06-23",
    sourceName: "Rockstar Games via Critical Hit",
    sourceUrl: "https://www.criticalhit.net/gaming/l-a-noire-available-on-pc-soon/",
    note: "Rockstar shared this console shipment total when it announced the PC version, five weeks after launch."
  },
  {
    ...rdr,
    metric: "shipped", valueM: 5, qualifier: "over",
    window: "early_report", windowLabel: "Through Jun 8, 2010", territory: "Worldwide",
    reportedOn: "2010-06-08",
    sourceName: "Take-Two · Q2 FY2010",
    sourceUrl: "https://ir.take2games.com/static-files/5c4b9f34-db7f-45cb-9c10-1e890bcef711#page=3",
    note: "The first Redemption passed five million copies shipped within three weeks of its May 18 debut."
  },
  {
    ...ivMay,
    metric: "shipped", valueM: 11, qualifier: "over",
    window: "early_report", territory: "Worldwide",
    note: "Take-Two counted shipments to retailers separately from purchases by players."
  },

  // Local tracking panels. Do not add regional observations to global totals.
  {
    ...vi,
    metric: "sold_through", valueM: 1, qualifier: "over",
    window: "three_days", windowLabel: "First three days · boxed", territory: "France",
    reportedOn: "2026-11-26",
    sourceName: "The Game Business",
    sourceUrl: "https://www.thegamebusiness.com/p/no-disc-no-problem-gta-6-is-the-biggest",
    note: "The Game Business reported over a million boxed copies in France. This count excludes digital storefronts."
  },
  {
    ...vi,
    metric: "sold_through", valueM: 1.130425, qualifier: "reported",
    window: "early_report", windowLabel: "Week ending Nov 22, 2026", territory: "Spain",
    reportedOn: "2026-11-30",
    sourceName: "GSD and AEVI via Vandal",
    sourceUrl: "https://vandal.elespanol.com/noticia/2026334008/gta-6-arraso-en-espana-durante-su-debut-vendio-mas-de-1-millon-de-copias-en-la-semana-de-lanzamiento/",
    note: "Spain’s chart combined 322,719 boxed copies with digital storefront purchases for 1,130,425 total sales."
  },
  {
    ...vi,
    metric: "sold_through", valueM: 0.200759, qualifier: "about",
    window: "early_report", windowLabel: "Week ending Nov 22, 2026 · PS5", territory: "Japan",
    reportedOn: "2026-11-26",
    sourceName: "Famitsu",
    sourceUrl: "https://www.famitsu.com/article/202611/95209?page=1",
    note: "Famitsu estimated 200,759 boxed copies for PS5 in Japan. Its chart excludes digital storefronts."
  },
  {
    ...v,
    metric: "sold_through", valueM: 0.386727, qualifier: "about",
    window: "early_report", windowLabel: "Launch chart, 2013 · PS3 and Xbox 360", territory: "Japan",
    reportedOn: "2025-11-24",
    sourceName: "Famitsu",
    sourceUrl: "https://www.famitsu.com/article/202511/58530",
    note: "Famitsu estimated 360,115 copies on PS3 and 26,612 on Xbox 360 in GTA V’s first Japanese chart."
  },
  {
    ...v,
    metric: "sold_through", valueM: 1.57, qualifier: "reported",
    window: "day_one", windowLabel: "Day one", territory: "United Kingdom",
    reportedOn: "2013-09-18",
    sourceName: "GfK Chart-Track via MCV",
    sourceUrl: "https://mcvuk.com/business-news/gta-v-is-the-fastest-selling-game-in-uk-history/",
    note: "Roughly 2,000 UK stores opened at midnight for GTA V."
  },
  {
    ...iv,
    metric: "sold_through", valueM: 0.631, qualifier: "reported",
    window: "day_one", windowLabel: "Day one", territory: "United Kingdom",
    reportedOn: "2008-05-07",
    sourceName: "Chart-Track via Engadget",
    sourceUrl: "https://www.engadget.com/2008-05-07-uk-gtaiv-first-week-sales-926-000-copies.html",
    note: "Chart-Track revised the UK opening day from its initial 609,000 estimate to 631,000."
  },
  {
    ...sanAndreas,
    metric: "sold_through", valueM: 0.501, qualifier: "about",
    window: "day_one", windowLabel: "Day one", territory: "United Kingdom",
    reportedOn: "2008-04-30",
    sourceName: "Chart-Track via MCV",
    sourceUrl: "https://mcvuk.com/development-news/gta-iv-smashes-day-one-sales-record/",
    note: "San Andreas set this UK record on PS2 alone on October 29, 2004."
  },
  {
    ...v,
    metric: "sold_through", valueM: 2.25, qualifier: "over",
    window: "early_report", windowLabel: "First five days", territory: "United Kingdom",
    reportedOn: "2013-09-23",
    sourceName: "Chart-Track via MCV",
    sourceUrl: "https://mcvuk.com/business-news/gta-v-sells-2-25m-copies-in-a-week-in-the-uk/",
    note: "The first chart covered Tuesday through Saturday. GTA V sold more than twice as many copies as GTA IV in that span."
  },
  {
    ...iv,
    metric: "sold_through", valueM: 0.926, qualifier: "about",
    window: "early_report", windowLabel: "First five days", territory: "United Kingdom",
    reportedOn: "2008-05-06",
    sourceName: "Chart-Track via MCV",
    sourceUrl: "https://mcvuk.com/business-news/gta-iv-shatters-uk-first-week-sales-records/",
    note: "The UK chart covered the first five days of sales on Xbox 360 and PS3, from April 29 to May 3."
  },
  {
    ...sanAndreas,
    metric: "sold_through", valueM: 0.677, qualifier: "about",
    window: "early_report", windowLabel: "First two days", territory: "United Kingdom",
    reportedOn: "2008-05-06",
    sourceName: "Chart-Track via MCV",
    sourceUrl: "https://mcvuk.com/business-news/gta-iv-shatters-uk-first-week-sales-records/",
    note: "San Andreas arrived on a Friday, leaving only two days of sales in its first UK chart."
  },
  {
    ...vice,
    metric: "sold_through", valueM: 0.25, qualifier: "about",
    window: "early_report", windowLabel: "UK launch chart, 2002", territory: "United Kingdom",
    reportedOn: "2004-11-03",
    sourceName: "Chart-Track via The Guardian",
    sourceUrl: "https://www.theguardian.com/technology/gamesblog/2004/nov/03/soldout",
    note: "The first UK chart counted about a quarter of a million copies. Chart weeks can cover fewer than seven days on sale."
  },
  {
    ...sanAndreas,
    metric: "sold_through", valueM: 3.6, qualifier: "about",
    window: "early_report", windowLabel: "Month ending Nov 27, 2004", territory: "United States",
    reportedOn: "2004-12-20",
    sourceName: "NPD via Take-Two · 2004 Form 10-K",
    sourceUrl: "https://www.sec.gov/Archives/edgar/data/946581/000112528204006450/b401856_10k.htm",
    note: "San Andreas led US PS2 sales over the month tracked by NPD."
  },
  {
    gameId: "chinatown_wars", title: "Grand Theft Auto: Chinatown Wars", year: 2009,
    metric: "sold_through", valueM: 0.089, qualifier: "reported",
    window: "early_report", windowLabel: "March 2009 retail chart", territory: "United States",
    reportedOn: "2009-04-17",
    sourceName: "NPD via Game Developer",
    sourceUrl: "https://www.gamedeveloper.com/game-platforms/-i-gta-chinatown-wars-i-sells-89-000-in-first-month",
    note: "This figure covers the US Nintendo DS debut. The PSP and mobile releases came later."
  },
  {
    ...rdr,
    metric: "sold_through", valueM: 1.513, qualifier: "reported",
    window: "early_report", windowLabel: "May 2010 retail chart", territory: "United States",
    reportedOn: "2010-07-01",
    sourceName: "NPD via Shacknews",
    sourceUrl: "https://www.shacknews.com/article/64583/may-npd-red-dead-redeems",
    note: "The May chart closed on May 29 with 945,900 copies on Xbox 360 and 567,100 on PS3."
  },
  {
    ...laNoire, ...mayNpd,
    metric: "sold_through", valueM: 0.9, qualifier: "nearly",
    window: "early_report", windowLabel: "May 2011 retail chart", territory: "United States",
    note: "The US retail panel tracked just under 900,000 copies in the console launch month."
  },
  {
    ...maxPayne, ...mayNpd,
    metric: "sold_through", valueM: 0.44, qualifier: "reported",
    window: "early_report", windowLabel: "May 2012 retail chart", territory: "United States",
    note: "NPD tracked 440,000 US retail sales in May, the month Max Payne 3 reached consoles."
  }
];
