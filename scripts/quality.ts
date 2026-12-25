/// <reference types="bun" />
/// <reference types="node" />
/// <reference lib="esnext" />
/**
 * quality - the part `quality`: one row a ticker with what the quality screener of accounts (a predictable business that
 * competitors cannot easily hurt) reads and no other published summary holds. Pure: computed from the tables `annual` and
 * `fiscalYears` of the ticker document, the dividends per calendar year of the Stocks file and two metrics of the Stocks feed
 * taken as they are. Every number is rounded to 2 decimals, null = no data, never a guess
 */
import { dividendHistory } from 'stocks/scripts/metrics/dividends';

type Table = { fields: readonly string[]; rows: readonly (readonly unknown[])[] };
type Doc = Record<string, unknown>;

export const QUALITY_FIELDS: string[] = ['ticker', 'industry', 'fcfNegativeYears5y', 'fcfPayout', 'operatingMargin', 'revenueWorstYear5y', 'grossMarginDrop5y', 'sharesChange1y', 'sharesChange5y', 'dividendCut5y'];

const YEARS = 5;
/** A year-end more than this many days from one year before the next is a hole or a changed fiscal year: the run is not consecutive */
const YEAR_DAYS: readonly [number, number] = [340, 390];
const DAY_MS = 86400000;
const num = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : null);
const round2 = (v: number | null): number | null => (v === null || !Number.isFinite(v) ? null : Math.round(v * 100) / 100);

/** One column of a table of the ticker document for its first `n` rows (newest first), null unless there are `n` consecutive fiscal years */
function years(doc: Doc, key: string, n: number): ((field: string) => (number | null)[]) | null {
  const t = doc[key] as Table | undefined;
  if (!t || !Array.isArray(t.rows) || t.rows.length < n) return null;
  const rows = t.rows.slice(0, n);
  const end = t.fields.indexOf('end');
  const consecutive = rows.every((r, i) => {
    if (i === 0) return true;
    const gap = (Date.parse(String(rows[i - 1]![end])) - Date.parse(String(r[end]))) / DAY_MS;
    return gap >= YEAR_DAYS[0] && gap <= YEAR_DAYS[1];
  });
  if (!consecutive) return null;
  return (field) => { const at = t.fields.indexOf(field); return rows.map((r) => (at < 0 ? null : num(r[at]))); };
}

const full = (xs: (number | null)[] | undefined): number[] | null => (xs && xs.every((x) => x !== null) ? xs as number[] : null);

/** Change of the diluted share count from `n` fiscal years ago to the latest one, % (the counts of Stocks are split restated) */
function sharesChange(doc: Doc, n: number): number | null {
  const s = years(doc, 'fiscalYears', n + 1)?.('sharesDiluted');
  const now = s?.[0] ?? null, before = s?.[n] ?? null;
  return now === null || before === null || now <= 0 || before <= 0 ? null : (now / before - 1) * 100;
}

/** true when a complete calendar year of the last 5 paid over 10% less than the year it is judged by and the next did not come back: the cut rule of Stocks (dividendCut10y) on a window of 5 years; null without a dividend in it */
function dividendCut(annualDps: unknown, asOf: string | null): boolean | null {
  if (!Array.isArray(annualDps) || !asOf) return null;
  const from = Number(asOf.slice(0, 4)) - 1 - YEARS;
  return dividendHistory((annualDps as { year: number; dps: number }[]).filter((a) => a && a.year >= from), asOf).dividendCut10y;
}

/** The row of one company, in the order of QUALITY_FIELDS */
export function qualityOf(company: { ticker: string; industry?: unknown; asOfDate?: unknown; metrics?: Record<string, unknown> }, meta: unknown, doc: Doc): (string | number | boolean | null)[] {
  const market = (meta as { market?: { annualDps?: unknown } } | null)?.market;
  const five = years(doc, 'annual', YEARS);
  const fcf = full(five?.('fcf'));
  const revenue6 = full(years(doc, 'annual', YEARS + 1)?.('revenue'));
  const revenue = full(five?.('revenue')), gross = full(five?.('grossProfit'));
  const margins = revenue && gross && revenue.every((r) => r > 0) ? gross.map((g, i) => (g / revenue[i]!) * 100) : null;
  const changes = revenue6 && revenue6.every((r) => r > 0) ? revenue6.slice(0, YEARS).map((r, i) => (r / revenue6[i + 1]! - 1) * 100) : null;
  return [
    company.ticker,
    typeof company.industry === 'string' && company.industry ? company.industry : null,
    fcf ? fcf.filter((x) => x <= 0).length : null,
    round2(num(company.metrics?.fcfPayout)),
    round2(num(company.metrics?.operatingMargin)),
    round2(changes ? Math.min(...changes) : null),
    round2(margins ? margins[0]! - Math.max(...margins) : null),
    round2(sharesChange(doc, 1)),
    round2(sharesChange(doc, YEARS)),
    dividendCut(market?.annualDps, typeof company.asOfDate === 'string' ? company.asOfDate : null),
  ];
}
