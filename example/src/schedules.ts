import type { IconName, IconScheduleRule } from "@howincodes/expo-dynamic-app-icon";

import { listIconNames } from "./icons";

/** `YYYY-MM-DD` in local time (toISOString would shift the day in UTC). */
export function localDay(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function pick(names: IconName[], preferred: string): IconName | null {
  return names.find((name) => name === preferred) ?? null;
}

interface FestivalWindow {
  id: string;
  icon: string;
  from: string;
  to: string;
}

/**
 * Pipkin's festival calendar. Festivals on a fixed day are yearly `"MM-DD"`
 * rules; festivals that follow a lunar or lunisolar calendar move every year,
 * so they get one dated window per year. Diwali, Eid, Holi and Lunar New Year
 * dates are the commonly published ones and can differ by a day by region or
 * moon sighting: ship your own dates.
 */
const DATED: FestivalWindow[] = [
  { id: "diwali-2026", icon: "diwali", from: "2026-11-05", to: "2026-11-11" }, // Diwali 8 Nov 2026
  { id: "lunar-new-year-2027", icon: "lunarNewYear", from: "2027-02-04", to: "2027-02-12" }, // 6 Feb 2027
  { id: "eid-al-fitr-2027", icon: "eid", from: "2027-03-08", to: "2027-03-12" }, // about 9-10 Mar 2027
  { id: "holi-2027", icon: "holi", from: "2027-03-20", to: "2027-03-23" }, // 22 Mar 2027
  { id: "eid-al-adha-2027", icon: "eid", from: "2027-05-15", to: "2027-05-19" }, // about 16-17 May 2027
  { id: "diwali-2027", icon: "diwali", from: "2027-10-26", to: "2027-11-01" }, // 29 Oct 2027
];

const YEARLY: FestivalWindow[] = [
  { id: "valentines", icon: "valentine", from: "02-07", to: "02-14" },
  { id: "halloween", icon: "halloween", from: "10-24", to: "10-31" },
  { id: "christmas", icon: "christmas", from: "12-01", to: "12-26" },
];

/**
 * The festival schedule for this build: dated windows that have not ended yet
 * (narrow, so they come first), then the yearly ones. Rules whose icon this
 * platform's build does not have are left out.
 */
export function buildFestivalRules(today: Date): IconScheduleRule[] {
  const names = listIconNames();
  const day = localDay(today);
  const rules: IconScheduleRule[] = [];
  for (const w of [...DATED.filter((d) => d.to >= day), ...YEARLY]) {
    const icon = pick(names, w.icon);
    if (icon) rules.push({ id: w.id, icon, from: w.from, to: w.to });
  }
  return rules;
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** `"2026-12-07"` -> `"7 Dec"`, `"12-31"` -> `"31 Dec, yearly"`. */
export function formatRuleDate(value: IconScheduleRule["from"]): string {
  if (value instanceof Date) return `${value.getDate()} ${MONTHS[value.getMonth()]}`;
  const yearly = /^(\d{2})-(\d{2})$/.exec(value);
  if (yearly) return `${Number(yearly[2])} ${MONTHS[Number(yearly[1]) - 1]}`;
  const dated = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
  if (dated) return `${Number(dated[3])} ${MONTHS[Number(dated[2]) - 1]}`;
  return value;
}

export function isYearly(rule: IconScheduleRule): boolean {
  return typeof rule.from === "string" && /^\d{2}-\d{2}$/.test(rule.from);
}
