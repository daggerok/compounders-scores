/// <reference types="bun" />
/// <reference types="node" />
/// <reference lib="esnext" />
/**
 * rating - the part `rating`: one row a ticker with the ten numbers the accounts rating "Top dividend stocks" reads and no
 * other part holds. Pure: computed from the tables of the ticker document (`annual`, `quarters`, `fiscalYears`) and the price date, so the summary and the
 * ticker file always agree and one read of `api/rating.json` replaces one read of every ticker file. Every number is rounded
 * to 2 decimals, null = no data
 */

import { consecutive } from 'stocks/scripts/metrics/compounder';
import { MAX_QUARTER_AGE_DAYS } from 'stocks/scripts/metrics/history';

type Table = { fields: readonly string[]; rows: readonly (readonly unknown[])[] };
type Doc = Record<string, unknown>;
type Rec = Record<string, number | string | null>;

export const RATING_FIELDS: string[] = ['ticker', 'epsGrowthTtm', 'epsGrowthLy', 'netMarginTtm', 'netMargin5y', 'grossMargin5y', 'fcfMargin5y', 'capexToRevenueTtm', 'roce5y', 'roe5y', 'roic5y'];

const DAY_MS = 86400000;
const round2 = (v: number | null): number | null => (v === null || !Number.isFinite(v) ? null : Math.round(v * 100) / 100);
const num = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : null);

/** The rows of a table of the ticker document as records, newest first as stored */
function records(doc: Doc, key: string): Rec[] {
  const t = doc[key] as Table | undefined;
  if (!t || !Array.isArray(t.fields) || !Array.isArray(t.rows)) return [];
  return t.rows.map((r) => {
    const o: Rec = {};
    t.fields.forEach((f, i) => { const v = r[i]; o[f] = typeof v === 'string' ? v : num(v); });
    return o;
  });
}

const sum = (xs: (number | null)[]): number | null => (xs.some((x) => x === null) ? null : (xs as number[]).reduce((a, b) => a + b, 0));
const ratio = (a: number | null, b: number | null): number | null => (a === null || b === null || b <= 0 ? null : (a / b) * 100);
const mean = (xs: (number | null)[]): number | null => (xs.length === 0 || xs.some((x) => x === null) ? null : (xs as number[]).reduce((a, b) => a + b, 0) / xs.length);
/** a base that rounds to 0 at 4 decimals is 0: four EPS that cancel out leave a float remainder, not a base */
const growth = (now: number | null, before: number | null): number | null => (now === null || before === null || Math.round(before * 1e4) <= 0 ? null : ((now - before) / before) * 100);
const days = (a: unknown, b: unknown): number => (typeof a === 'string' && typeof b === 'string' ? (Date.parse(a) - Date.parse(b)) / DAY_MS : NaN);

/** Four quarters in a row: the ends of the first and the fourth are 3 quarters apart (240 to 300 days), else the run has a hole */
const inARow = (q: Rec[]): boolean => q.length === 4 && days(q[0]!.end, q[3]!.end) >= 240 && days(q[0]!.end, q[3]!.end) <= 300;

/** The newest quarter ended at most MAX_QUARTER_AGE_DAYS before the price date, else the four quarters are not the last 12 months (FRO had quarters up to 2014); false without a price date */
const isRecent = (q: Rec[], priceAsOf: string | null): boolean => q.length > 0 && days(priceAsOf, q[0]!.end) <= MAX_QUARTER_AGE_DAYS;

/** `n + 1` rows of `annual` (newest first) exist and are fiscal years in a row */
const yearsInARow = (a: Rec[], n: number): boolean => consecutive(a as unknown as Parameters<typeof consecutive>[0], n);

/** The last 5 fiscal years of `annual` (newest first), only when all 5 are there, in a row */
const five = (a: Rec[]): Rec[] | null => (yearsInARow(a, 4) ? a.slice(0, 5) : null);

/** Capex of four quarters added up, null when a quarter is negative: a derived fourth quarter (year minus nine months) then is not a real one */
const capexSum = (q: Rec[]): number | null => sum(q.map((r) => { const v = num(r.capex); return v !== null && v < 0 ? null : v; }));

/**
 * Diluted EPS of every quarter (newest first, null = unknown). A quarter takes its own `epsDiluted`. A fourth quarter has none in
 * the filings (it is derived as year minus nine months), so it is the `epsDiluted` of the fiscal year that ends on the same day
 * minus the three quarters before it, when those three are consecutive (ends 60 to 125 days apart, the first 240 to 300 days
 * before the fourth) and each has its own `epsDiluted`
 */
export function quarterEps(quarters: Rec[], fiscalYears: Rec[]): (number | null)[] {
  return quarters.map((q, i) => {
    const own = num(q.epsDiluted);
    if (own !== null) return own;
    const fy = fiscalYears.find((r) => r.end === q.end);
    const year = fy ? num(fy.epsDiluted) : null;
    const three = quarters.slice(i + 1, i + 4);
    if (year === null || three.length < 3) return null;
    const span = days(q.end, three[2]!.end);
    const steps = [q, ...three].every((r, k, all) => k === 0 || (days(all[k - 1]!.end, r.end) >= 60 && days(all[k - 1]!.end, r.end) <= 125));
    if (!steps || span < 240 || span > 300) return null;
    const eps = three.map((r) => num(r.epsDiluted));
    return eps.some((x) => x === null) ? null : year - (eps as number[]).reduce((a, b) => a + b, 0);
  });
}

/** The ten numbers of one ticker document at the date of its price, in the order of RATING_FIELDS after the ticker */
export function ratingOf(ticker: string, doc: Doc, priceAsOf: string | null): (string | number | null)[] {
  const annual = records(doc, 'annual');
  const quarters = records(doc, 'quarters');
  const epsQ = quarterEps(quarters, records(doc, 'fiscalYears'));
  const q4 = quarters.slice(0, 4);
  const q8 = quarters.slice(4, 8);
  const ttm = inARow(q4) && isRecent(q4, priceAsOf);
  const prevRow = inARow(q8) && days(q4[0]!.end, q8[0]!.end) >= 330 && days(q4[0]!.end, q8[0]!.end) <= 400;
  const col = (rows: Rec[], k: string): (number | null)[] => rows.map((r) => num(r[k]));
  const y5 = five(annual);
  // an annual-only foreign filer has no quarters: its last 12 months are the checked Yahoo amounts Stocks keeps apart; four SEC quarters always win
  const yahoo = (doc.yahooTtm ?? null) as Rec | null;
  const last12 = ttm ? { netIncome: sum(col(q4, 'netIncome')), capex: capexSum(q4), revenue: sum(col(q4, 'revenue')) }
    : yahoo && isRecent([yahoo], priceAsOf) ? { netIncome: num(yahoo.netIncome), capex: num(yahoo.capex), revenue: num(yahoo.revenue) } : null;
  const netMarginTtm = last12 ? ratio(last12.netIncome, last12.revenue) : null;
  const capexToRevenueTtm = last12 ? ratio(last12.capex, last12.revenue) : null;
  // return on capital of one fiscal year: ROCE = operating income x (1 - tax) / (assets - current liabilities); ROIC = the same income / (debt + equity - cash); ROE = net income / equity
  // a tax rate below 0 or above 0.5 is a one-off of that year and counts as 0.21, the bounds of roicYear in Stocks (behind roicMin10y); a missing rate stays null
  const perYear = (f: (r: Rec) => number | null): number | null => (y5 ? mean(y5.map(f)) : null);
  const nopat = (r: Rec): number | null => {
    const income = num(r.operatingIncome), tax = num(r.taxRate);
    return income === null || tax === null ? null : income * (1 - (tax >= 0 && tax <= 0.5 ? tax : 0.21));
  };
  const cap = (a: number | null, b: number | null): number | null => (a === null || b === null ? null : a - b);
  const out: (number | null)[] = [
    ttm && prevRow ? growth(sum(epsQ.slice(0, 4)), sum(epsQ.slice(4, 8))) : null,
    yearsInARow(annual, 1) ? growth(num(annual[0]!.eps), num(annual[1]!.eps)) : null,
    netMarginTtm,
    y5 ? ratio(sum(col(y5, 'netIncome')), sum(col(y5, 'revenue'))) : null,
    y5 ? ratio(sum(col(y5, 'grossProfit')), sum(col(y5, 'revenue'))) : null,
    y5 ? ratio(sum(col(y5, 'fcf')), sum(col(y5, 'revenue'))) : null,
    capexToRevenueTtm,
    perYear((r) => ratio(nopat(r), cap(num(r.assets), num(r.currentLiabilities)))),
    perYear((r) => ratio(num(r.netIncome), num(r.equity))),
    perYear((r) => { const d = num(r.debt), e = num(r.equity), c = num(r.cash); return ratio(nopat(r), d === null || e === null || c === null ? null : d + e - c); }),
  ];
  return [ticker, ...out.map(round2)];
}
