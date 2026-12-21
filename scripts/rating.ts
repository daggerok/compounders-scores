/// <reference types="bun" />
/// <reference types="node" />
/// <reference lib="esnext" />
/**
 * rating - the part `rating`: one row a ticker with the ten numbers the accounts rating "Top dividend stocks" reads and no
 * other part holds. Pure: computed from the tables of the ticker document (`annual`, `quarters`), so the summary and the
 * ticker file always agree and one read of `api/rating.json` replaces one read of every ticker file. Every number is rounded
 * to 2 decimals, null = no data
 */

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
const growth = (now: number | null, before: number | null): number | null => (now === null || before === null || before <= 0 ? null : ((now - before) / before) * 100);
const days = (a: unknown, b: unknown): number => (typeof a === 'string' && typeof b === 'string' ? (Date.parse(a) - Date.parse(b)) / DAY_MS : NaN);

/** Four quarters in a row: the ends of the first and the fourth are 3 quarters apart (240 to 300 days), else the run has a hole */
const inARow = (q: Rec[]): boolean => q.length === 4 && days(q[0]!.end, q[3]!.end) >= 240 && days(q[0]!.end, q[3]!.end) <= 300;

/** The last 5 fiscal years of `annual` (newest first), only when all 5 are there */
const five = (a: Rec[]): Rec[] | null => (a.length >= 5 ? a.slice(0, 5) : null);

/** The ten numbers of one ticker document, in the order of RATING_FIELDS after the ticker */
export function ratingOf(ticker: string, doc: Doc): (string | number | null)[] {
  const annual = records(doc, 'annual');
  const quarters = records(doc, 'quarters');
  const q4 = quarters.slice(0, 4);
  const q8 = quarters.slice(4, 8);
  const ttm = inARow(q4);
  const prevRow = inARow(q8) && days(q4[0]!.end, q8[0]!.end) >= 330 && days(q4[0]!.end, q8[0]!.end) <= 400;
  // EPS of a quarter = net income / diluted weighted shares; TTM = the sum of four
  const eps = (q: Rec[]): number | null => sum(q.map((r) => (num(r.netIncome) !== null && num(r.sharesDiluted) !== null && r.sharesDiluted! > 0 ? (r.netIncome as number) / (r.sharesDiluted as number) : null)));
  const col = (rows: Rec[], k: string): (number | null)[] => rows.map((r) => num(r[k]));
  const y5 = five(annual);
  const netMarginTtm = ttm ? ratio(sum(col(q4, 'netIncome')), sum(col(q4, 'revenue'))) : null;
  const capexToRevenueTtm = ttm ? ratio(sum(col(q4, 'capex')), sum(col(q4, 'revenue'))) : null;
  // return on capital of one fiscal year: ROCE = operating income x (1 - tax) / (assets - current liabilities); ROIC = the same income / (debt + equity - cash); ROE = net income / equity
  const perYear = (f: (r: Rec) => number | null): number | null => (y5 ? mean(y5.map(f)) : null);
  const nopat = (r: Rec): number | null => (num(r.operatingIncome) !== null && num(r.taxRate) !== null ? (r.operatingIncome as number) * (1 - (r.taxRate as number)) : null);
  const cap = (a: number | null, b: number | null): number | null => (a === null || b === null ? null : a - b);
  const out: (number | null)[] = [
    ttm && prevRow ? growth(eps(q4), eps(q8)) : null,
    annual.length >= 2 ? growth(num(annual[0]!.eps), num(annual[1]!.eps)) : null,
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
