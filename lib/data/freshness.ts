export const officialDataFreshness = {
  latestOfficialAsOfDate: "2026-11-19",
  latestOfficialLabel: "Rockstar GTA VI launch metrics published November 20, 2026",
  nextOfficialReportDate: "Unannounced",
  nextOfficialReportLabel: "Take-Two Q3 FY2027 results",
  // Internal review reminder only. Take-Two has not published a call date.
  reviewBy: "2027-02-01"
} as const;

export function isOfficialBaselineStale(now = new Date()) {
  return now.getTime() >= new Date(`${officialDataFreshness.reviewBy}T23:59:59-05:00`).getTime();
}
