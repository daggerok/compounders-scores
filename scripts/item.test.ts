/// <reference types="bun" />
/// <reference types="node" />
// The tests of the item of this repo (scripts/item.ts and scripts/fields.ts): its name, the tickers of a run, the coverage row and
// the ticker document of one company, the field table against README.md, and a run without inputs. Only made-up inputs
import { describe, expect, test } from 'bun:test';
import { mkdirSync, readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { checkRepo } from 'data-repo-core/check';
import type { Io } from 'data-repo-core/update-data';
import { FIELD_DEFS, GAP_DEFS } from './fields';
import { ANNUAL_FIELDS, build, COVERAGE_FIELDS, coverageOf, FISCAL_YEAR_FIELDS, ITEM, QUARTER_FIELDS, tickersOf, type Company, type Day } from './item';
import { PROCESSOR } from './update-data';

const ROOT = join(__dirname, '..');

describe('item', () => {
  test('the item is named as the repo, the core is pinned and the repo passes the check', () => {
    const pkg: { name?: unknown; dataDeps?: { item?: unknown }; dependencies?: Record<string, unknown> } = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'));
    expect(pkg.name).toBe(ITEM);
    expect(pkg.dataDeps?.item).toBe(ITEM);
    expect(String(pkg.dependencies?.['data-repo-core'])).toMatch(/^github:daggerok\/data-repo-core#/);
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
  const company: Company = { ticker: 'DEMO', name: 'Demo Two', asOfDate: '2026-12-10', dataFile: 'companies/DEMO/meta.json' };
  const days: Day[] = [{ date: '2026-10-30', close: 10 }, { date: '2026-11-28', close: 11 }, { date: '2026-12-10', close: 12 }];

  test('a company with a SEC layer in EUR and a 20-F', () => {
    const meta = {
      fundamentals: {
        sec: { currency: 'EUR', annualForm: '20-F', taxonomy: 'us-gaap', fy: { end: ['2025-12-31', '2024-12-31'], revenue: [110, 100], sharesDiluted: [10, 10] }, quarters: { end: [] } },
        annual: [{ end: '2025-12-31', revenue: 110, grossProfit: 60, operatingIncome: 30, debt: 5, equity: 50, cash: 7, taxRate: 0.2 }],
      },
    };
    const { row, doc } = coverageOf(company, meta, days);
    expect(row).toEqual(['DEMO', 'Demo Two', 'tickers/DEMO.json', true, 'EUR', '20-F', 2, 0, 1, 3, '2025-12-31', null, '2026-12-10', ['notUsd', 'foreignForm', 'noQuarters', 'fiscalYearsBelow10', 'monthEndsBelow96']]);
    expect(doc.source).toEqual({ stocksFile: 'https://daggerok.github.io/Stocks/api/stocks/companies/DEMO/meta.json', currency: 'EUR', annualForm: '20-F', taxonomy: 'us-gaap' });
    const rows = (key: string): unknown => (doc[key] as { rows: unknown }).rows;
    expect(rows('annual')).toEqual([['2025-12-31', 110, 60, 30, null, null, null, null, null, null, null, 5, 50, 7, 0.2]]);
    expect(rows('fiscalYears')).toEqual([['2025-12-31', 110, null, null, 10], ['2024-12-31', 100, null, null, 10]]);
    expect(rows('quarters')).toEqual([]);
    expect(rows('monthly10y')).toEqual([['2026-10-30', 10], ['2026-11-28', 11]]);
  });

  test('a company without a Stocks file', () => {
    const { row, doc } = coverageOf(company, null, days);
    expect(row).toEqual(['DEMO', 'Demo Two', 'tickers/DEMO.json', false, null, null, 0, 0, 0, 3, null, null, '2026-12-10', ['noSecLayer', 'monthEndsBelow96']]);
    const rows = (key: string): unknown => (doc[key] as { rows: unknown }).rows;
    expect(rows('annual')).toEqual([]);
    expect(rows('fiscalYears')).toEqual([]);
    expect(rows('quarters')).toEqual([]);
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
    want(['date', 'close'], 'tickers.monthly10y');
    expect(missing).toEqual([]);
    const rowsOfReadme = readFileSync(join(ROOT, 'README.md'), 'utf8').split('\n').filter((l) => l.indexOf('|') === 0);
    const named = (id: string): boolean => rowsOfReadme.some((l) => l.indexOf('`' + id + '`') >= 0);
    const unnamed = FIELD_DEFS.filter((f) => f.in === 'coverage').map((f) => f.id).concat(GAP_DEFS.map((g) => g.id)).filter((id) => !named(id));
    expect(unnamed).toEqual([]);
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
});
