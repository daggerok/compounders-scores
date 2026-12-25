/// <reference types="bun" />
/// <reference types="node" />
// The tests of the item of this repo (scripts/item.ts and scripts/fields.ts): its name, the tickers of a run, the coverage row and
// the ticker document of one company, the field table against README.md, and a run without inputs. Inputs are made up, except the published years of PSMT, CMP and AAPL in the tax rate test
import { describe, expect, test } from 'bun:test';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { checkRepo } from 'scores-core/check';
import type { Io } from 'scores-core/update-data';
import { FIELD_DEFS, GAP_DEFS } from './fields';
import { ANNUAL_FIELDS, build, COVERAGE_FIELDS, coverageOf, CRITERIA_DEFS, FISCAL_YEAR_FIELDS, ITEM, LEVELS_FIELDS, levelsOf, QUALITY_FIELDS, RATING_FIELDS, MONTHLY_FIELDS, QUARTER_FIELDS, READ_AT_ONCE, tickersOf, valuesOf, VALUES_FIELDS, YEARLY_FIELDS, type Company, type Day } from './item';
import { COMPOUNDER_CRITERION_IDS } from 'stocks/src/core/scoring/buy-criteria';
import { PROCESSOR } from './update-data';
import { quarterEps, ratingOf } from './rating';

const ROOT = join(__dirname, '..');

describe('item', () => {
  test('the item is named as the repo, the core is pinned and the repo passes the check', () => {
    const pkg: { name?: unknown; dataDeps?: { item?: unknown }; dependencies?: Record<string, unknown> } = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'));
    expect(pkg.name).toBe(ITEM);
    expect(pkg.dataDeps?.item).toBe(ITEM);
    expect(String(pkg.dependencies?.['scores-core'])).toMatch(/^github:daggerok\/scores-core#/);
    expect(PROCESSOR.dataset).toBe(ITEM);
    expect(checkRepo(ROOT, ITEM).errors).toEqual([]);
  });

  test('tickers of a run: arguments first, else TICKERS, normalized, no repeats', () => {
    expect(tickersOf(['ma', 'V'], { TICKERS: 'AAPL' })).toEqual(['MA', 'V']);
    expect(tickersOf([], { TICKERS: 'aapl, msft;brk.b  AAPL' })).toEqual(['AAPL', 'MSFT', 'BRK-B']);
    expect(tickersOf(['--help'], {})).toEqual([]);
    expect(tickersOf([], {})).toEqual([]);
  });
});

describe('coverage', () => {
  const company: Company = { ticker: 'DEMO', name: 'Demo Two', asOfDate: '2026-12-10', dataFile: './companies/DEMO/meta.json' };
  const days: Day[] = [{ date: '2026-10-30', close: 10 }, { date: '2026-11-28', close: 11 }, { date: '2026-12-10', close: 12 }];

  test('a company with a SEC layer in EUR and a 20-F', () => {
    const meta = {
      fundamentals: {
        sec: { currency: 'EUR', annualForm: '20-F', taxonomy: 'us-gaap', fy: { end: ['2025-12-31', '2024-12-31'], revenue: [110, 100], sharesDiluted: [10, 10], buybacks: [4, 3], dividendsPaid: [2] }, quarters: { end: [] } },
        annual: [{ end: '2025-12-31', revenue: 110, grossProfit: 60, operatingIncome: 30, debt: 5, equity: 50, cash: 7, taxRate: 0.2 }],
      },
    };
    const { row, doc } = coverageOf(company, meta, days);
    expect(row).toEqual(['DEMO', 'Demo Two', 'tickers/DEMO.json', true, 'EUR', '20-F', 2, 0, 1, 3, '2025-12-31', null, '2026-12-10', ['notUsd', 'foreignForm', 'noQuarters', 'fiscalYearsBelow10', 'monthEndsBelow96']]);
    expect(doc.source).toEqual({ stocksFile: 'https://daggerok.github.io/Stocks/api/stocks/companies/DEMO/meta.json', currency: 'EUR', annualForm: '20-F', taxonomy: 'us-gaap' });
    const rows = (key: string): unknown => (doc[key] as { rows: unknown }).rows;
    expect(rows('annual')).toEqual([['2025-12-31', 110, 60, 30, null, null, null, null, null, null, null, 5, 50, 7, 0.2]]);
    expect(rows('fiscalYears')).toEqual([['2025-12-31', 110, null, null, null, 10, 4, 2, null], ['2024-12-31', 100, null, null, null, 10, 3, null, null]]);
    expect(rows('quarters')).toEqual([]);
    expect(rows('monthly10y')).toEqual([['2026-10-30', 10, null, null, null, null], ['2026-11-28', 11, null, null, null, null]]);
  });

  test('a company without a Stocks file', () => {
    const { row, doc } = coverageOf(company, null, days);
    expect(row).toEqual(['DEMO', 'Demo Two', 'tickers/DEMO.json', false, null, null, 0, 0, 0, 3, null, null, '2026-12-10', ['noSecLayer', 'monthEndsBelow96']]);
    expect((doc.source as { stocksFile: unknown }).stocksFile).toBe('https://daggerok.github.io/Stocks/api/stocks/companies/DEMO/meta.json');
    const rows = (key: string): unknown => (doc[key] as { rows: unknown }).rows;
    expect(rows('annual')).toEqual([]);
    expect(rows('fiscalYears')).toEqual([]);
    expect(rows('quarters')).toEqual([]);
  });
});

describe('values', () => {
  const company: Company = { ticker: 'DEMO', name: 'Demo Two', price: 12, asOfDate: '2026-12-10', dataFile: 'companies/DEMO/meta.json' };
  const demo = [
    { end: '2025-12-31', revenue: 150, grossProfit: 90, operatingIncome: 45, operatingCashFlow: 50, capex: 6, assets: 300, currentLiabilities: 75, debt: 50, equity: 100, cash: 30, taxRate: 0.2 },
    { end: '2024-12-31', revenue: 140, grossProfit: 84, operatingIncome: 40, operatingCashFlow: 45, capex: 5, debt: 50, equity: 90, cash: 20, taxRate: 0.2 },
    { end: '2023-12-31', revenue: 120, grossProfit: 72, operatingIncome: 30, operatingCashFlow: 35, capex: 5, debt: 50, equity: 80, cash: 20, taxRate: 0.2 },
    { end: '2022-12-31', revenue: 125, grossProfit: 75, operatingIncome: 35, operatingCashFlow: 40, capex: 4, debt: 50, equity: 70, cash: 20, taxRate: 0.2 },
    { end: '2021-12-31', revenue: 100, grossProfit: 60, operatingIncome: 25, operatingCashFlow: 30, capex: 4, debt: 50, equity: 60, cash: 10, taxRate: 0.2 },
    { end: '2020-12-31', revenue: 90, grossProfit: 54, operatingIncome: 18, operatingCashFlow: 20, capex: 3, debt: 50, equity: 50, cash: 10, taxRate: 0.2 },
  ];

  test('a company without a Stocks file: the ticker and 26 nulls', () => {
    const row = valuesOf(company, null, []);
    expect(VALUES_FIELDS.length).toBe(27);
    expect(row.length).toBe(27);
    expect(row[0]).toBe('DEMO');
    expect(row.slice(1).every((v) => v === null)).toBe(true);
    expect(coverageOf(company, null, []).values).toEqual(row);
  });

  test('six made-up annual rows: the 14 compounder values, no layer so no own-history value', () => {
    const row = valuesOf(company, { fundamentals: { annual: demo } }, []);
    const by: Record<string, unknown> = {};
    VALUES_FIELDS.forEach((f, i) => { by[f] = row[i]; });
    expect(by).toMatchObject({ ticker: 'DEMO', capexToCfo5y: 12, capexToRevenue5y: 3.78, opMarginDelta5y: 10, incrementalEbitMargin5y: 45, roce: 20, peOwn: null, pePct10y: null, revenueWorstYear10y: null, franchiseChecks10y: null });
  });

  test('yearly10y of the six rows: five changes, newest first', () => {
    const { doc } = coverageOf(company, { fundamentals: { annual: demo } }, []);
    expect(doc.yearly10y).toEqual({
      fields: YEARLY_FIELDS,
      rows: [['2025-12-31', 7.14, 12.5], ['2024-12-31', 16.67, 33.33], ['2023-12-31', -4, -14.29], ['2022-12-31', 25, 40], ['2021-12-31', 11.11, 38.89]],
    });
    expect((coverageOf(company, null, []).doc.yearly10y as { rows: unknown }).rows).toEqual([]);
  });
});

describe('levels', () => {
  const company: Company = { ticker: 'DEMO', price: 12, asOfDate: '2026-12-10', dataFile: 'companies/DEMO/meta.json', sector: 'Technology', industry: 'Software - Application', metrics: {} };
  const demo = [
    { end: '2025-12-31', revenue: 150, grossProfit: 90, operatingIncome: 45, operatingCashFlow: 50, capex: 6, assets: 300, currentLiabilities: 75, debt: 50, equity: 100, cash: 30, taxRate: 0.2 },
    { end: '2024-12-31', revenue: 140, grossProfit: 84, operatingIncome: 40, operatingCashFlow: 45, capex: 5, debt: 50, equity: 90, cash: 20, taxRate: 0.2 },
    { end: '2023-12-31', revenue: 120, grossProfit: 72, operatingIncome: 30, operatingCashFlow: 35, capex: 5, debt: 50, equity: 80, cash: 20, taxRate: 0.2 },
    { end: '2022-12-31', revenue: 125, grossProfit: 75, operatingIncome: 35, operatingCashFlow: 40, capex: 4, debt: 50, equity: 70, cash: 20, taxRate: 0.2 },
    { end: '2021-12-31', revenue: 100, grossProfit: 60, operatingIncome: 25, operatingCashFlow: 30, capex: 4, debt: 50, equity: 60, cash: 10, taxRate: 0.2 },
    { end: '2020-12-31', revenue: 90, grossProfit: 54, operatingIncome: 18, operatingCashFlow: 20, capex: 3, debt: 50, equity: 50, cash: 10, taxRate: 0.2 },
  ];

  test('the fields are the ticker and the nine criteria, the defs carry the range and the levels text', () => {
    expect(LEVELS_FIELDS.slice(1).slice().sort()).toEqual(COMPOUNDER_CRITERION_IDS.slice().sort());
    expect(LEVELS_FIELDS[0]).toBe('ticker');
    expect(CRITERIA_DEFS.map((d) => d.id).sort()).toEqual(LEVELS_FIELDS.slice(1).slice().sort());
    CRITERIA_DEFS.forEach((d) => {
      expect(d.range[0]).toBeLessThan(d.range[1]);
      expect(d.name.en.length).toBeGreaterThan(0);
    });
  });

  test('no Stocks file: the ticker and nine nulls', () => {
    expect(levelsOf(company, valuesOf(company, null, []))).toEqual(['DEMO', ...LEVELS_FIELDS.slice(1).map(() => null)]);
  });

  test('six made-up annual rows: the integers of the criteria that read the annual rows, own-history ones null without a layer', () => {
    const row = levelsOf(company, valuesOf(company, { fundamentals: { annual: demo } }, []));
    expect(row.length).toBe(LEVELS_FIELDS.length);
    expect(row[0]).toBe('DEMO');
    expect(row.slice(1).every((v) => v === null || (typeof v === 'number' && Number.isInteger(v)))).toBe(true);
    expect(row[LEVELS_FIELDS.indexOf('cOwnHistoryPe10Y')]).toBeNull();
    expect(row[LEVELS_FIELDS.indexOf('cCapexToCfo5Y')]).not.toBeNull();
    expect(row[LEVELS_FIELDS.indexOf('cRoce')]).not.toBeNull();
  });
});

describe('fields', () => {
  test('every column has a field entry and README.md names every coverage field and gap', () => {
    const has = (id: string, where: string): boolean => FIELD_DEFS.some((f) => f.id === id && f.in === where);
    const missing: string[] = [];
    const want = (ids: readonly string[], where: string): void => ids.forEach((id) => { if (!has(id, where)) missing.push(`${where}.${id}`); });
    want(COVERAGE_FIELDS, 'coverage');
    want(ANNUAL_FIELDS, 'tickers.annual');
    want(FISCAL_YEAR_FIELDS, 'tickers.fiscalYears');
    want(QUARTER_FIELDS, 'tickers.quarters');
    want(MONTHLY_FIELDS, 'tickers.monthly10y');
    want(YEARLY_FIELDS, 'tickers.yearly10y');
    want(VALUES_FIELDS, 'values');
    want(LEVELS_FIELDS, 'levels');
    want(RATING_FIELDS, 'rating');
    want(QUALITY_FIELDS, 'quality');
    expect(missing).toEqual([]);
    const rowsOfReadme = readFileSync(join(ROOT, 'README.md'), 'utf8').split('\n').filter((l) => l.indexOf('|') === 0);
    const named = (id: string): boolean => rowsOfReadme.some((l) => l.indexOf('`' + id + '`') >= 0);
    const unnamed = FIELD_DEFS.filter((f) => f.in === 'coverage' || f.in === 'values' || f.in === 'rating' || f.in === 'quality').map((f) => f.id).concat(GAP_DEFS.map((g) => g.id)).filter((id) => !named(id));
    expect(unnamed).toEqual([]);
  });
});

describe('fields: both languages', () => {
  test('every formula is an { en, ru } text with both languages filled, Russian differs from English where the text has words', () => {
    const bad = FIELD_DEFS.filter((f) => !f.formula || !f.formula.en || !f.formula.ru).map((f) => `${f.in}.${f.id}`);
    expect(bad).toEqual([]);
    const noRussian = FIELD_DEFS.filter((f) => /[a-z]{4} [a-z]{3}/.test(f.formula.en) && !/[а-я]/i.test(f.formula.ru)).map((f) => `${f.in}.${f.id}`);
    expect(noRussian).toEqual([]);
  });

  test('meta.fields of the dataset carries the formula as { en, ru }', () => {
    const f = FIELD_DEFS.find((x) => x.in === 'values' && x.id === 'roce');
    expect(JSON.parse(JSON.stringify(f)).formula).toEqual({ en: expect.any(String), ru: expect.any(String) });
  });
});

describe('build', () => {
  test('no Stocks feed next to the repo: nothing to build', async () => {
    const siblings = join(ROOT, `.tmp-test-${process.pid}-build`);
    try {
      mkdirSync(siblings, { recursive: true });
      const io: Io = { siblings, inputs: 'local', fetch: async () => new Response('', { status: 404 }), log: () => undefined, argv: [], env: {} };
      expect(await build(io)).toBeNull();
    } finally { rmSync(siblings, { recursive: true, force: true }); }
  });

  // a made-up Stocks clone of more companies than one batch; every company but the last names a file
  const COUNT = READ_AT_ONCE * 2 + 3;
  const names = Array.from({ length: COUNT }, (_, i) => `DEMO${COUNT - i}`);
  const withFeed = async (name: string, check: (io: Io, stocks: string) => Promise<void>): Promise<void> => {
    const siblings = join(ROOT, `.tmp-test-${process.pid}-${name}`);
    const stocks = join(siblings, 'Stocks', 'api', 'stocks');
    try {
      const companies = names.map((ticker, i) => ({ ticker, asOfDate: '2026-12-10', ...(i < COUNT - 1 ? { dataFile: `./companies/${ticker}/meta.json` } : {}) }));
      names.slice(0, -1).forEach((t, i) => {
        mkdirSync(join(stocks, 'companies', t), { recursive: true });
        writeFileSync(join(stocks, 'companies', t, 'meta.json'), JSON.stringify({ history: { pages: ['page-1.json'] } }));
        writeFileSync(join(stocks, 'companies', t, 'page-1.json'), JSON.stringify({ rows: [{ Date: '2026-11-30', Close: i + 1 }, { Date: '2026-12-10', Close: i + 2 }] }));
      });
      writeFileSync(join(stocks, 'index.json'), JSON.stringify({ generatedAt: '2026-12-11T00:00:00Z', companies }));
      await check({ siblings, inputs: 'local', fetch: async () => new Response('', { status: 404 }), log: () => undefined, argv: [], env: {} }, stocks);
    } finally { rmSync(siblings, { recursive: true, force: true }); }
  };

  test('companies are read in batches: every row in the order of the feed with its own closes, no dataFile gives an empty row', async () => {
    await withFeed('batches', async (io) => {
      const made = await build(io);
      made!.parts.forEach((p) => expect(p.rows.map((r) => r[0])).toEqual(names));
      const closes = names.map((t) => (made!.details!.docs[t]!.monthly10y as { rows: unknown[][] }).rows.map((r) => r[1]));
      expect(closes).toEqual(names.map((_, i) => (i < COUNT - 1 ? [i + 1] : [])));
      const last = made!.parts[0]!.rows[COUNT - 1]!;
      expect(last[COVERAGE_FIELDS.indexOf('gaps')]).toContain('noSecLayer');
    });
  });

  test('a company file or a history page that Stocks names and that is not there fails the run', async () => {
    await withFeed('lost', async (io, stocks) => {
      const lost = names[READ_AT_ONCE + 1]!;
      rmSync(join(stocks, 'companies', lost, 'page-1.json'));
      await expect(build(io)).rejects.toThrow(`companies/${lost}/page-1.json, but it could not be read`);
      rmSync(join(stocks, 'companies', lost, 'meta.json'));
      await expect(build(io)).rejects.toThrow(`companies/${lost}/meta.json, but it could not be read`);
    });
  });
});

/** The rating of the made-up company at a price date, by default one soon after its newest quarter */
const rate = (doc: Record<string, unknown>, priceAsOf: string | null = '2026-12-10') => ratingOf('DEMO', doc, priceAsOf);

describe('rating', () => {
  const years = (n: number) => Array.from({ length: n }, (_, i) => ({ end: `${2025 - i}-12-31`, revenue: 1000, grossProfit: 500, netIncome: 100, eps: i === 0 ? 1.1 : 1, fcf: 150, assets: 2000, currentLiabilities: 1000, debt: 400, equity: 500, cash: 100, taxRate: 0.2, operatingIncome: 200 }));
  const quarter = (end: string, income: number, epsDiluted: number | null = null) => ({ end, revenue: 250, netIncome: income, capex: 10, sharesDiluted: 100, epsDiluted });
  // eight made-up quarters, newest first: four at 30 and four at 25 a quarter
  const ends = ['2026-09-30', '2026-06-30', '2026-03-31', '2025-12-31', '2025-09-30', '2025-06-30', '2025-03-31', '2024-12-31'];
  const docOf = (quarters: ReturnType<typeof quarter>[], annual = years(6), fy: { end: string; epsDiluted: number | null }[] = []): Record<string, unknown> => ({
    fiscalYears: { fields: FISCAL_YEAR_FIELDS, rows: fy.map((a) => FISCAL_YEAR_FIELDS.map((f) => (a as Record<string, unknown>)[f] ?? null)) },
    annual: { fields: ANNUAL_FIELDS, rows: annual.map((a) => ANNUAL_FIELDS.map((f) => (a as Record<string, unknown>)[f] ?? null)) },
    quarters: { fields: QUARTER_FIELDS, rows: quarters.map((q) => QUARTER_FIELDS.map((f) => (q as Record<string, unknown>)[f] ?? null)) },
  });
  const by = (row: unknown[]): Record<string, unknown> => { const o: Record<string, unknown> = {}; RATING_FIELDS.forEach((f, i) => { o[f] = row[i]; }); return o; };

  test('the fields are the ticker and ten numbers', () => {
    expect(RATING_FIELDS.length).toBe(11);
    expect(RATING_FIELDS[0]).toBe('ticker');
  });

  test('made-up Demo company: every number by hand', () => {
    const q = ends.map((e, i) => quarter(e, i < 4 ? 30 : 25, i < 4 ? 0.3 : 0.25));
    expect(by(rate(docOf(q)))).toEqual({
      ticker: 'DEMO',
      epsGrowthTtm: 20, // (4 x 0.30) / (4 x 0.25) - 1, diluted EPS of the quarters
      epsGrowthLy: 10, // 1.1 / 1
      netMarginTtm: 12, // 120 / 1000
      netMargin5y: 10,
      grossMargin5y: 50,
      fcfMargin5y: 15,
      capexToRevenueTtm: 4, // 40 / 1000
      roce5y: 16, // 200 x 0.8 / 1000
      roe5y: 20, // 100 / 500
      roic5y: 20, // 160 / (400 + 500 - 100)
    });
  });

  test('an annual-only foreign company takes the 12 months of Yahoo; four SEC quarters win, an old period or a missing block is null', () => {
    const yahooTtm = { end: '2026-09-30', currency: 'EUR', revenue: 2000, netIncome: 680, capex: 88 };
    expect(by(rate({ ...docOf([]), yahooTtm }))).toMatchObject({ epsGrowthTtm: null, netMarginTtm: 34, capexToRevenueTtm: 4.4 });
    expect(by(rate({ ...docOf([]), yahooTtm: { ...yahooTtm, capex: null } }))).toMatchObject({ netMarginTtm: 34, capexToRevenueTtm: null });
    expect(by(rate({ ...docOf(ends.slice(0, 4).map((e) => quarter(e, 30))), yahooTtm }))).toMatchObject({ netMarginTtm: 12, capexToRevenueTtm: 4 });
    expect(by(rate({ ...docOf([]), yahooTtm: { ...yahooTtm, end: '2025-12-31' } }))).toMatchObject({ netMarginTtm: null, capexToRevenueTtm: null });
    expect(by(rate(docOf([])))).toMatchObject({ netMarginTtm: null, capexToRevenueTtm: null });
    const demo = { ticker: 'DEMO', asOfDate: '2026-12-10' };
    expect(coverageOf(demo, { fundamentals: { yahooTtm } }, []).doc.yahooTtm).toEqual(yahooTtm);
    expect('yahooTtm' in coverageOf(demo, { fundamentals: {} }, []).doc).toBe(false);
  });

  test('gaps are null: no quarters in a row, four quarters only, fewer than five years, a loss a year ago, no tax rate', () => {
    const four = ends.slice(0, 4).map((e) => quarter(e, 30));
    expect(by(rate(docOf(four)))).toMatchObject({ epsGrowthTtm: null, netMarginTtm: 12, capexToRevenueTtm: 4 });
    const hole = [ends[0]!, ends[1]!, ends[3]!, ends[4]!].map((e) => quarter(e, 30));
    expect(by(rate(docOf(hole)))).toMatchObject({ netMarginTtm: null, capexToRevenueTtm: null });
    expect(by(rate(docOf([], years(4))))).toMatchObject({ netMargin5y: null, roce5y: null, roe5y: null, roic5y: null, epsGrowthLy: 10 });
    const loss = years(6); loss[1]!.eps = -1;
    expect(by(rate(docOf([], loss))).epsGrowthLy).toBeNull();
    const noTax = years(6).map((a) => ({ ...a, taxRate: null as unknown as number }));
    expect(by(rate(docOf([], noTax)))).toMatchObject({ roce5y: null, roic5y: null, roe5y: 20, netMargin5y: 10 });
  });

  test('the last 12 months are null when the newest quarter ended more than 200 days before the price date', () => {
    const q = ends.map((e, i) => quarter(e, i < 4 ? 30 : 25, i < 4 ? 0.3 : 0.25));
    const at = (doc: Record<string, unknown>, priceAsOf: string | null) => by(rate(doc, priceAsOf));
    const full = { epsGrowthTtm: 20, netMarginTtm: 12, capexToRevenueTtm: 4 }, none = { epsGrowthTtm: null, netMarginTtm: null, capexToRevenueTtm: null };
    expect(at(docOf(q), '2026-10-30')).toMatchObject(full);
    expect(at(docOf(q), '2027-04-18')).toMatchObject(full); // 2026-09-30 + 200 days
    expect(at(docOf(q), '2027-04-19')).toMatchObject({ ...none, netMargin5y: 10, epsGrowthLy: 10 }); // the yearly numbers stay
    expect(at(docOf(q), null)).toMatchObject(none);
    // the published quarters of FRO end in June 2014
    const fro = docOf(['2014-06-30', '2014-03-31', '2013-12-31', '2013-09-30'].map((e) => quarter(e, 30)));
    expect(at(fro, '2026-12-23')).toMatchObject(none);
    const company: Company = { ticker: 'DEMO', asOfDate: '2026-12-23' };
    const columns = (rows: ReturnType<typeof quarter>[]) => Object.fromEntries(QUARTER_FIELDS.map((f) => [f, rows.map((r) => (r as Record<string, unknown>)[f] ?? null)]));
    const margin = (rows: ReturnType<typeof quarter>[]) => by(coverageOf(company, { fundamentals: { sec: { currency: 'USD', quarters: columns(rows) } } }, []).rating).netMarginTtm;
    expect(margin(q)).toBe(12);
    expect(margin(q.slice(4))).toBeNull(); // ends 2025-09-30
  });

  test('a tax rate of 0 or 0.5 is used as it is, one below 0 or above 0.5 counts as 0.21', () => {
    const at = (taxRate: number) => by(rate(docOf([], years(5).map((a) => ({ ...a, taxRate })))));
    expect(at(0)).toMatchObject({ roce5y: 20, roic5y: 25 }); // 200 / 1000, 200 / 800
    expect(at(0.5)).toMatchObject({ roce5y: 10, roic5y: 12.5 });
    for (const rate of [-0.01, 0.51, 167.5]) expect(at(rate)).toMatchObject({ roce5y: 15.8, roic5y: 19.75 }); // 200 x 0.79
  });

  test('published years of PSMT, CMP (one-off tax rates) and AAPL (none)', () => {
    // end, operating income, assets, current liabilities, debt, equity, cash, tax rate
    type Year = [string, number, number, number, number, number, number, number];
    const of = (rows: Year[]) => by(rate(docOf([], rows.map(([end, operatingIncome, assets, currentLiabilities, debt, equity, cash, taxRate]) =>
      ({ ...years(1)[0]!, end, operatingIncome, assets, currentLiabilities, debt, equity, cash, taxRate })))));
    expect(of([
      ['2026-08-31', 261017000, 2602927000, 854792000, 169406000, 1455350000, 332201000, 0.26839058753260897],
      ['2025-08-31', 232510000, 2269157000, 726271000, 198883000, 1247372000, 314210000, 0.28386231343644974],
      ['2024-08-31', 220944000, 2022694000, 680148000, 138367000, 1122965000, 225529000, 638.9591836734694],
      ['2023-08-31', 184516000, 2005608000, 634477000, 148359000, 1107043000, 331065000, 0.3542972974570211],
      ['2022-08-31', 167066000, 1808400000, 579456000, 147879000, 991073000, 248870000, 0.3315283753460213],
    ])).toMatchObject({ roce5y: 10.5, roic5y: 14.35 });
    expect(of([
      ['2026-09-30', 115900000, 1399200000, 253700000, 767200000, 259600000, 18600000, 0.6031746031746031],
      ['2025-09-30', 25300000, 1519400000, 265600000, 832200000, 234100000, 59700000, 0.2557],
      ['2024-09-30', -116800000, 1640100000, 217000000, 917500000, 316600000, 20200000, 0.2563],
      ['2023-09-30', 77400000, 1816900000, 274600000, 805300000, 521000000, 38700000, 0.6195652173913043],
      ['2022-09-30', 45400000, 1652400000, 233000000, 947600000, 265200000, 46100000, 167.5],
    ])).toMatchObject({ roce5y: 1.98, roic5y: 2.32 });
    expect(of([
      ['2026-09-26', 158063000000, 404548000000, 169915000000, 80111000000, 112093000000, 56722000000, 0.169947939235228],
      ['2025-09-27', 133050000000, 359241000000, 165631000000, 98657000000, 73733000000, 54697000000, 0.15610002335586043],
      ['2024-09-28', 123216000000, 364980000000, 176392000000, 106629000000, 56950000000, 65171000000, 0.24091185164189982],
      ['2023-09-30', 114301000000, 352583000000, 145308000000, 111088000000, 62146000000, 61555000000, 0.14719174228036858],
      ['2022-09-24', 119437000000, 352755000000, 153982000000, 120069000000, 50672000000, 48304000000, 0.16204461684424407],
    ])).toMatchObject({ roce5y: 52.18, roic5y: 91.26 });
  });

  test('an EPS base that rounds to 0 at 4 decimals is 0: no EPS growth (EVCM had a float remainder as the base)', () => {
    // newest first: four made-up quarters at 0.1, a year before four that cancel out to a remainder above 0
    const before = [0.06, 0.04, -0.04, -0.06]; // EVCM, the four quarters up to 2025-09-30
    expect(before.reduce((a, b) => a + b, 0)).toBeGreaterThan(0);
    const q = ends.map((e, i) => quarter(e, 30, i < 4 ? 0.1 : before[i - 4]!));
    expect(by(rate(docOf(q))).epsGrowthTtm).toBeNull();
    const annual = years(6); annual[1]!.eps = 0.00004;
    expect(by(rate(docOf([], annual))).epsGrowthLy).toBeNull();
  });

  test('a hole in the fiscal years: no five-year number across it, no growth of the last year over it (ATNM had 5 rows over 14 years)', () => {
    const atnm = years(5).map((a, i) => ({ ...a, end: ['2025-12-31', '2023-12-31', '2022-12-31', '2021-12-31', '2011-12-31'][i]! }));
    expect(by(rate(docOf([], atnm)))).toMatchObject({ netMargin5y: null, roe5y: null, epsGrowthLy: null });
    const skip = (at: number) => years(7).filter((_, i) => i !== at);
    const none = { netMargin5y: null, grossMargin5y: null, fcfMargin5y: null, roce5y: null, roe5y: null, roic5y: null };
    expect(by(rate(docOf([], skip(2))))).toMatchObject({ ...none, epsGrowthLy: 10 });
    expect(by(rate(docOf([], skip(1))))).toMatchObject({ ...none, epsGrowthLy: null });
    expect(by(rate(docOf([], skip(5))))).toMatchObject({ netMargin5y: 10, roe5y: 20 }); // the hole is older than the 5 years
  });

  test('a negative capex quarter gives no capex intensity, the margin stays (CSR had a derived fourth quarter below 0)', () => {
    const q = ends.slice(0, 4).map((e, i) => ({ ...quarter(e, 30), capex: [5862000, 7635000, 5316000, -170543000][i]! })); // CSR
    expect(by(rate(docOf(q)))).toMatchObject({ capexToRevenueTtm: null, netMarginTtm: 12 });
  });

  test('no tables at all: ten nulls, and coverageOf gives the same row as the ticker document', () => {
    expect(rate({})).toEqual(['DEMO', ...RATING_FIELDS.slice(1).map(() => null)]);
    const company: Company = { ticker: 'DEMO', name: 'Demo Two', asOfDate: '2026-12-10', dataFile: 'companies/DEMO/meta.json' };
    const got = coverageOf(company, { fundamentals: { annual: years(6) } }, []);
    expect(got.rating).toEqual(rate(got.doc));
    expect(by(got.rating)).toMatchObject({ netMargin5y: 10, roe5y: 20 });
  });
});

describe('rating: epsGrowthTtm from diluted EPS (as TradingView)', () => {
  const quarter = (end: string, epsDiluted: number | null) => ({ end, revenue: 250, netIncome: 30, capex: 10, sharesDiluted: 100, epsDiluted });
  const fy = (end: string, epsDiluted: number | null) => ({ end, epsDiluted });
  const docOf = (quarters: ReturnType<typeof quarter>[], years: ReturnType<typeof fy>[]): Record<string, unknown> => ({
    quarters: { fields: QUARTER_FIELDS, rows: quarters.map((q) => QUARTER_FIELDS.map((f) => (q as Record<string, unknown>)[f] ?? null)) },
    fiscalYears: { fields: FISCAL_YEAR_FIELDS, rows: years.map((y) => FISCAL_YEAR_FIELDS.map((f) => (y as Record<string, unknown>)[f] ?? null)) },
  });
  const growth = (d: Record<string, unknown>): unknown => rate(d)[RATING_FIELDS.indexOf('epsGrowthTtm')];
  // newest first; Demo fiscal year ends on 30 September, the newest quarter is a fourth one without its own EPS
  const ends = ['2026-09-30', '2026-06-30', '2026-03-31', '2025-12-31', '2025-09-30', '2025-06-30', '2025-03-31', '2024-12-31'];

  test('a fourth quarter is derived: year EPS minus the three quarters before it', () => {
    const q = [quarter(ends[0]!, null), quarter(ends[1]!, 0.3), quarter(ends[2]!, 0.3), quarter(ends[3]!, 0.3), quarter(ends[4]!, 0.25), quarter(ends[5]!, 0.25), quarter(ends[6]!, 0.25), quarter(ends[7]!, 0.25)];
    expect(quarterEps(q.map((r) => ({ ...r })), [{ end: ends[0]!, epsDiluted: 1.2 }])[0]).toBeCloseTo(0.3, 9);
    // last year: the fourth quarter 2025-09-30 has no EPS either, year 1.0 - 3 x 0.25 = 0.25; TTM 1.2 / 1.0
    expect(growth(docOf(q, [fy(ends[0]!, 1.2), fy(ends[4]!, 1.0)]))).toBe(20);
  });

  test('gaps are null: no year EPS, a quarter without EPS inside the nine months, a hole in the quarters', () => {
    const base = [quarter(ends[0]!, null), quarter(ends[1]!, 0.3), quarter(ends[2]!, 0.3), quarter(ends[3]!, 0.3), quarter(ends[4]!, 0.25), quarter(ends[5]!, 0.25), quarter(ends[6]!, 0.25), quarter(ends[7]!, 0.25)];
    expect(growth(docOf(base, []))).toBeNull();
    expect(growth(docOf(base, [fy(ends[0]!, null)]))).toBeNull();
    const missing = base.map((r, i) => (i === 2 ? quarter(r.end, null) : r));
    expect(growth(docOf(missing, [fy(ends[0]!, 1.2)]))).toBeNull();
    const hole = [base[0]!, base[1]!, base[3]!, base[4]!, base[5]!, base[6]!, base[7]!];
    expect(growth(docOf(hole, [fy(ends[0]!, 1.2)]))).toBeNull();
  });

  test('a fiscal year that ends on another day does not give a fourth quarter', () => {
    const q = [quarter(ends[0]!, null), quarter(ends[1]!, 0.3), quarter(ends[2]!, 0.3), quarter(ends[3]!, 0.3)];
    expect(quarterEps(q.map((r) => ({ ...r })), [{ end: '2026-12-31', epsDiluted: 1.2 }])[0]).toBeNull();
  });

  test('a loss a year ago (TTM EPS before not above 0) is null', () => {
    const q = ends.map((e, i) => quarter(e, i < 4 ? 0.3 : -0.1));
    expect(growth(docOf(q, []))).toBeNull();
  });

  test('old ticker files without epsDiluted or fiscalYears still compute, to null', () => {
    const oldQuarters = { fields: QUARTER_FIELDS.filter((f) => f !== 'epsDiluted'), rows: ends.map((e) => [e, null, 250, 30, null, null, 10, 100, null, null, null, null, null].slice(0, QUARTER_FIELDS.length - 1)) };
    expect(growth({ quarters: oldQuarters })).toBeNull();
  });
});

