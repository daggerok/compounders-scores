/// <reference types="bun" />
/// <reference types="node" />
/// <reference lib="esnext" />
/**
 * item - what this data repo holds: for every ticker of the Stocks feed, what Stocks has to compute the compounder measures
 * from. One row a ticker in the part `coverage`, one file a ticker under api/tickers/ with the series. The tickers are inputs:
 * nothing here calls a ticker a compounder. Reads the published files of Stocks (the clone next to this repo first) and
 * imports the Stocks code pinned by commit in package.json
 */
import { posix } from 'node:path';
import type { DatasetInput, Row } from 'scores-core/lib/dataset';
import type { Io } from 'scores-core/update-data';
import { readInput } from 'scores-core/lib/inputs';
import { monthEnds } from 'stocks/scripts/metrics/history';
import { OWN_HISTORY_METRIC_KEYS, ownHistoryMetrics, ownHistorySeries } from 'stocks/scripts/metrics/own-history';
import { COMPOUNDER_METRIC_KEYS, compounderMetrics, franchiseChecks10y, yoy, type AnnualRow } from 'stocks/scripts/metrics/compounder';
import type { SecFundamentals } from 'stocks/scripts/sec/companyfacts';
import { COMPOUNDER_DEFS, COMPOUNDER_RANGES, buyMetrics, scoreStockRow } from 'stocks/src/core/scoring/buy-criteria';
import { FIELD_DEFS, GAP_DEFS } from './fields';
import { QUALITY_FIELDS, qualityOf } from './quality';
import { RATING_FIELDS, ratingOf } from './rating';

export const ITEM = 'compounders-scores';
export const DETAILS_DIR = 'tickers';
export const MAX_BYTES = 201326592;
/** Companies read at the same time: two downloads each, one after another they took up to 24 of the 30 minutes of the job */
export const READ_AT_ONCE = 8;
export const COVERAGE_FIELDS = ['ticker', 'name', 'file', 'secLayer', 'currency', 'annualForm', 'fiscalYears', 'quarters', 'annualRows', 'monthEnds10y', 'lastFiscalYearEnd', 'lastQuarterEnd', 'priceAsOf', 'gaps'];
export const ANNUAL_FIELDS = ['end', 'revenue', 'grossProfit', 'operatingIncome', 'netIncome', 'eps', 'operatingCashFlow', 'capex', 'fcf', 'assets', 'currentLiabilities', 'debt', 'equity', 'cash', 'taxRate'];
export const FISCAL_YEAR_FIELDS = ['end', 'revenue', 'netIncome', 'operatingIncome', 'epsDiluted', 'sharesDiluted', 'buybacks', 'dividendsPaid', 'interestExpense'];
export const QUARTER_FIELDS = ['end', 'start', 'revenue', 'netIncome', 'operatingIncome', 'cfo', 'capex', 'epsDiluted', 'sharesDiluted', 'debt', 'cash', 'shortTermInvestments', 'minorityInterest', 'preferredStock'];

export const VALUES_FIELDS: string[] = ['ticker', ...OWN_HISTORY_METRIC_KEYS, ...COMPOUNDER_METRIC_KEYS];
export const LEVELS_FIELDS: string[] = ['ticker', 'cOwnHistoryPe10Y', 'cOwnHistoryPFcf10Y', 'cOwnHistory10Y', 'cCapexToCfo5Y', 'cCapexToRevenue5Y', 'cRoce', 'cRoicStable10Y', 'cRevenueResilience10Y', 'cEbitResilience10Y'];
export { QUALITY_FIELDS, RATING_FIELDS };
export const YEARLY_FIELDS = ['end', 'revenueChangePct', 'operatingIncomeChangePct'];
export const MONTHLY_FIELDS = ['date', 'close', 'pe', 'pFcf', 'evEbit', 'evSales'];

export type Day = { date: string; close: number };
export type Company = { ticker: string; name?: unknown; sector?: unknown; industry?: unknown; price?: unknown; asOfDate?: unknown; dataFile?: unknown; metrics?: Record<string, unknown> };

const STOCKS_SITE = 'https://daggerok.github.io/Stocks/api/stocks/';
const DAY_MS = 86400000;
const TEN_YEARS_DAYS = 3653;

const record = (x: unknown): Record<string, unknown> | null => (x !== null && typeof x === 'object' && !Array.isArray(x) ? x as Record<string, unknown> : null);
const text = (x: unknown): string | null => (typeof x === 'string' ? x : null);
const list = (x: unknown): unknown[] => (Array.isArray(x) ? x : []);
const normal = (t: string): string => t.toUpperCase().split('.').join('-');

/** Pure: the tickers of a run. The arguments that do not start with '-', else env.TICKERS; split on spaces, commas and semicolons, upper case, '.' becomes '-', a repeat is dropped; [] = every ticker of the feed */
export function tickersOf(argv: readonly string[], env: Record<string, string | undefined>): string[] {
  const args = argv.filter((a) => a.indexOf('-') !== 0);
  const raw = args.length ? args.join(' ') : (env.TICKERS ?? '');
  const out: string[] = [];
  raw.split(/[\s,;]+/).forEach((t) => {
    const n = normal(t.trim());
    if (n && out.indexOf(n) < 0) out.push(n);
  });
  return out;
}

/** Rows of a table of columns (`sec.fy`, `sec.quarters`): one row per element of `end`, the value of each field by index, else null */
function columnRows(table: Record<string, unknown> | null, fields: readonly string[]): Row[] {
  if (!table) return [];
  const ends = list(table.end);
  return ends.map((_, i) => fields.map((f) => {
    const column = table[f];
    if (!Array.isArray(column)) return null;
    const v: unknown = column[i];
    return v === undefined ? null : v;
  }));
}

const MULTIPLES = ['pe', 'pFcf', 'evEbit', 'evSales'] as const;
const round2 = (v: number | null): number | null => (v === null ? null : Math.round(v * 100) / 100);
const foreignLayer = (sec: Record<string, unknown> | null): boolean => sec !== null && (sec.currency !== 'USD' || sec.annualForm === '20-F' || sec.annualForm === '40-F');

/** Pure: the 26 values of one company, the way the Stocks updater wires them; every one null without a Stocks file */
export function valuesOf(company: Company, meta: unknown, days: Day[]): Row {
  const fundamentals = record(record(meta)?.fundamentals);
  const sec = record(fundamentals?.sec);
  const annual = list(fundamentals?.annual) as AnnualRow[];
  const foreign = foreignLayer(sec);
  const price = typeof company.price === 'number' && Number.isFinite(company.price) ? company.price : null;
  const out: Record<string, number | null> = {
    ...ownHistoryMetrics(days, price, foreign ? null : (sec as unknown as SecFundamentals | null)),
    ...compounderMetrics(annual),
  };
  out.franchiseChecks10y = franchiseChecks10y({ ...(company.metrics ?? {}), ...out });
  return [company.ticker, ...VALUES_FIELDS.slice(1).map((k) => out[k] ?? null)];
}

/** `meta.defs`: the nine criteria in the shape of `defs` of criteria.json of Stocks (icon, id, group, reads, range, name, tip, levels, substitute) */
export const CRITERIA_DEFS = COMPOUNDER_DEFS.map((d) => ({ icon: d.icon ?? '', id: d.id, group: d.group, reads: d.reads.slice(), range: COMPOUNDER_RANGES[d.id], name: d.name, tip: d.tip, levels: d.levels ?? '', substitute: d.substitute === true }));

/** Pure: the nine integer levels of one company, judged by the pinned Stocks code over the feed metrics plus the 26 values (a row of `valuesOf`); null = no data or not applicable */
export function levelsOf(company: Company, values: Row): Row {
  const metrics: Record<string, unknown> = { ...(company.metrics ?? {}) };
  VALUES_FIELDS.forEach((k, i) => { if (i > 0) metrics[k] = values[i] ?? null; });
  const got = buyMetrics(scoreStockRow(company.ticker, text(company.sector), text(company.industry), metrics));
  return [company.ticker, ...LEVELS_FIELDS.slice(1).map((id) => (typeof got[id] === 'number' ? got[id] as number : null))];
}

/** Pure: the coverage row, the values, levels, rating and quality rows and the ticker document of one company from its Stocks files; `meta` null = no file */
export function coverageOf(company: Company, meta: unknown, days: Day[]): { row: Row; values: Row; levels: Row; rating: Row; quality: Row; doc: Record<string, unknown> } {
  const fundamentals = record(record(meta)?.fundamentals);
  const sec = record(fundamentals?.sec);
  const annual = list(fundamentals?.annual);
  const last = days.length ? days[days.length - 1]! : null;
  const from = last ? new Date(Date.parse(last.date + 'T00:00:00Z') - TEN_YEARS_DAYS * DAY_MS).toISOString().slice(0, 10) : '';
  const months: Day[] = last ? monthEnds(days, from) : [];
  const fy = record(sec?.fy);
  const quarters = record(sec?.quarters);
  const fyEnds = list(fy?.end);
  const quarterEnds = list(quarters?.end);
  const currency = sec ? text(sec.currency) : null;
  const annualForm = sec ? text(sec.annualForm) : null;
  const years = sec ? fyEnds.length : 0;
  const quarterCount = sec ? quarterEnds.length : 0;
  const gaps: string[] = [];
  const has: Record<string, boolean> = {
    noSecLayer: sec === null,
    notUsd: sec !== null && currency !== 'USD',
    foreignForm: sec !== null && (annualForm === '20-F' || annualForm === '40-F'),
    noQuarters: sec !== null && quarterCount === 0,
    fiscalYearsBelow10: sec !== null && years < 10,
    quartersBelow40: sec !== null && quarterCount >= 1 && quarterCount <= 39,
    monthEndsBelow96: months.length < 96,
  };
  GAP_DEFS.forEach((g) => { if (has[g.id]) gaps.push(g.id); });
  const row: Row = [
    company.ticker, text(company.name), `${DETAILS_DIR}/${company.ticker}.json`, sec !== null, currency, annualForm, years, quarterCount,
    annual.length, months.length, sec && fyEnds.length ? text(fyEnds[0]) : null, sec && quarterEnds.length ? text(quarterEnds[0]) : null,
    text(company.asOfDate), gaps,
  ];
  const annualRows: Row[] = annual.map((a) => {
    const o = record(a) ?? {};
    return ANNUAL_FIELDS.map((f) => {
      const v = o[f];
      if (f === 'end') return typeof v === 'string' ? v : null;
      return typeof v === 'number' && Number.isFinite(v) ? v : null;
    });
  });
  const yearly: Row[] = [];
  for (let i = 0; i < Math.min(10, annual.length - 1); i += 1) {
    const now = record(annual[i]) ?? {}, then = record(annual[i + 1]) ?? {};
    const n = (o: Record<string, unknown>, k: string): number | null => (typeof o[k] === 'number' && Number.isFinite(o[k]) ? o[k] as number : null);
    yearly.push([typeof now.end === 'string' ? now.end : null, yoy(n(now, 'revenue'), n(then, 'revenue')), yoy(n(now, 'operatingIncome'), n(then, 'operatingIncome'))]);
  }
  const price = typeof company.price === 'number' && Number.isFinite(company.price) ? company.price : null;
  const series = ownHistorySeries(days, price, foreignLayer(sec) ? null : (sec as unknown as SecFundamentals | null));
  const multiples: Record<string, Record<(typeof MULTIPLES)[number], number | null>> = {};
  series.forEach((m) => { multiples[m.date] = m; });
  const lastMonth = last ? last.date.slice(0, 7) : '';
  const doc: Record<string, unknown> = {
    source: { stocksFile: text(company.dataFile) ? STOCKS_SITE + posix.normalize(String(company.dataFile)) : null, currency, annualForm, taxonomy: sec ? text(sec.taxonomy) : null },
    gaps,
    annual: { fields: ANNUAL_FIELDS, rows: annualRows },
    fiscalYears: { fields: FISCAL_YEAR_FIELDS, rows: sec ? columnRows(fy, FISCAL_YEAR_FIELDS) : [] },
    quarters: { fields: QUARTER_FIELDS, rows: sec ? columnRows(quarters, QUARTER_FIELDS) : [] },
    yearly10y: { fields: YEARLY_FIELDS, rows: yearly },
    monthly10y: { fields: MONTHLY_FIELDS, rows: months.filter((m) => m.date.slice(0, 7) < lastMonth).map((m) => [m.date, m.close, ...MULTIPLES.map((k) => round2(multiples[m.date]?.[k] ?? null))]) },
  };
  const yahooTtm = record(fundamentals?.yahooTtm);
  if (yahooTtm) doc.yahooTtm = yahooTtm; // only the companies that have it, the other files stay as they are
  const values = valuesOf(company, meta, days);
  return { row, values, levels: levelsOf(company, values), rating: ratingOf(company.ticker, doc, text(company.asOfDate)), quality: qualityOf(company, meta, doc), doc };
}

/** A file the Stocks feed names. It is always published, so one that is not there fails the run: an empty row would replace good values */
async function namedFile(io: Io, path: string): Promise<Record<string, unknown>> {
  const json = record(await readInput(io, 'Stocks', path));
  if (!json) throw new Error(`Stocks names ${path}, but it could not be read`);
  return json;
}

/** What Stocks has of one company. A company without a `dataFile` has nothing there, that is a legitimate empty row */
async function filesOf(io: Io, company: Company): Promise<{ meta: Record<string, unknown> | null; days: Day[] }> {
  const dataFile = text(company.dataFile);
  if (!dataFile) return { meta: null, days: [] };
  const meta = await namedFile(io, `api/stocks/${dataFile}`);
  return { meta, days: await daysOf(io, dataFile, meta) };
}

/** The daily closes of one company from the history pages its meta.json names, oldest first */
async function daysOf(io: Io, dataFile: string, meta: unknown): Promise<Day[]> {
  const dir = posix.dirname(dataFile);
  const out: Day[] = [];
  const pages = list(record(record(meta)?.history)?.pages);
  for (let i = 0; i < pages.length; i += 1) {
    const page = text(pages[i]);
    if (!page) continue;
    const json = await namedFile(io, `api/stocks/${dir}/${page}`);
    list(json.rows).forEach((r) => {
      const row = record(r);
      const close = Number(row?.Close);
      if (row && typeof row.Date === 'string' && Number.isFinite(close) && close > 0) out.push({ date: row.Date, close });
    });
  }
  return out.sort((a, b) => a.date.localeCompare(b.date));
}

export async function build(io: Io): Promise<DatasetInput | null> {
  const feed = record(await readInput(io, 'Stocks', 'api/stocks/index.json'));
  const companies = list(feed?.companies);
  if (!feed || !companies.length) return null;
  const want = tickersOf(io.argv, io.env);
  const chosen: Company[] = [];
  const seen: Record<string, boolean> = {};
  companies.forEach((c) => {
    const o = record(c);
    if (!o || typeof o.ticker !== 'string' || !o.ticker || seen[o.ticker]) return;
    if (want.length && want.indexOf(normal(o.ticker)) < 0) return;
    seen[o.ticker] = true;
    chosen.push(o as Company);
  });
  const found = chosen.map((c) => normal(c.ticker));
  want.forEach((t) => { if (found.indexOf(t) < 0) io.log(`[ skip ] ${t}: not in the Stocks feed`); });
  if (!chosen.length) return null;
  const rows: Row[] = [];
  const valueRows: Row[] = [];
  const levelRows: Row[] = [];
  const ratingRows: Row[] = [];
  const qualityRows: Row[] = [];
  const docs: Record<string, Record<string, unknown>> = {};
  let price: string | null = null;
  let batch: Awaited<ReturnType<typeof filesOf>>[] = [];
  for (let n = 1; n <= chosen.length; n += 1) {
    const at = (n - 1) % READ_AT_ONCE;
    // the next companies are read together, the rows keep the order of the feed
    if (at === 0) batch = await Promise.all(chosen.slice(n - 1, n - 1 + READ_AT_ONCE).map((c) => filesOf(io, c)));
    const company = chosen[n - 1]!;
    const { meta, days } = batch[at]!;
    const { row, values, levels, rating, quality, doc } = coverageOf(company, meta, days);
    rows.push(row);
    valueRows.push(values);
    levelRows.push(levels);
    ratingRows.push(rating);
    qualityRows.push(quality);
    docs[company.ticker] = doc;
    const asOf = text(company.asOfDate);
    if (asOf && (price === null || asOf > price)) price = asOf;
    if (n % 500 === 0) io.log(`[ read ] ${n} of ${chosen.length}`);
  }
  return {
    dataset: ITEM, generatedAt: String(feed.generatedAt ?? ''), asOf: { stocks: text(feed.generatedAt), price }, key: 'ticker', maxBytes: MAX_BYTES,
    partial: want.length > 0, parts: [{ name: 'coverage', fields: COVERAGE_FIELDS, rows }, { name: 'values', fields: VALUES_FIELDS, rows: valueRows }, { name: 'levels', fields: LEVELS_FIELDS, rows: levelRows }, { name: 'rating', fields: RATING_FIELDS, rows: ratingRows }, { name: 'quality', fields: QUALITY_FIELDS, rows: qualityRows }], details: { dir: DETAILS_DIR, docs },
    meta: { fields: FIELD_DEFS, gaps: GAP_DEFS, defs: CRITERIA_DEFS },
  };
}
