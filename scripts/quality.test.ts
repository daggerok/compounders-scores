/// <reference types="bun" />
import { describe, expect, test } from 'bun:test';
import { coverageOf, type Company } from './item';
import { QUALITY_FIELDS } from './quality';

// made-up numbers only
const company: Company = { ticker: 'DEMO', name: 'Demo Two', industry: 'Packaged Foods', price: 12, asOfDate: '2026-12-10', dataFile: 'companies/DEMO/meta.json', metrics: { fcfPayout: 55.555, operatingMargin: 21 } };
const REVENUE = [150, 140, 120, 125, 100, 90];
const annual = REVENUE.map((revenue, i) => ({ end: `${2025 - i}-12-31`, revenue, grossProfit: revenue * [0.5, 0.52, 0.6, 0.5, 0.5, 0.9][i]!, fcf: [20, 10, 5, 8, 9, -50][i]! }));
const fy = { end: annual.map((a) => a.end), sharesDiluted: [90, 95, 96, 97, 98, 100] };
const dps = (xs: Record<number, number>) => Object.keys(xs).map((y) => ({ year: Number(y), dps: xs[Number(y)]! }));
const of = (over: { annual?: unknown[]; fy?: unknown; annualDps?: unknown } = {}, c: Company = company): Record<string, unknown> => {
  const meta = { market: { annualDps: over.annualDps ?? [] }, fundamentals: { annual: over.annual ?? annual, sec: { currency: 'USD', fy: over.fy ?? fy } } };
  const row = coverageOf(c, meta, []).quality;
  expect(row.length).toBe(QUALITY_FIELDS.length);
  return Object.fromEntries(QUALITY_FIELDS.map((f, i) => [f, row[i]]));
};

describe('quality', () => {
  test('six fiscal years: every number from the last five, the metrics of the feed as they are', () => {
    expect(of()).toEqual({ ticker: 'DEMO', industry: 'Packaged Foods', fcfNegativeYears5y: 0, fcfPayout: 55.56, operatingMargin: 21, revenueWorstYear5y: -4, grossMarginDrop5y: -10, sharesChange1y: -5.26, sharesChange5y: -10, dividendCut5y: null });
  });

  test('a year with no free cash flow counts, one of zero too; a missing year is no data, never zero', () => {
    expect(of({ annual: annual.map((a, i) => (i === 1 ? { ...a, fcf: 0 } : i === 3 ? { ...a, fcf: -1 } : a)) }).fcfNegativeYears5y).toBe(2);
    expect(of({ annual: annual.map((a, i) => (i === 4 ? { ...a, fcf: null } : a)) }).fcfNegativeYears5y).toBeNull();
    expect(of({ annual: annual.slice(0, 4) })).toMatchObject({ fcfNegativeYears5y: null, revenueWorstYear5y: null, grossMarginDrop5y: null });
  });

  test('a hole between the fiscal years is not five years in a row', () => {
    const holed = annual.map((a, i) => (i >= 2 ? { ...a, end: `${2024 - i}-12-31` } : a));
    expect(of({ annual: holed })).toMatchObject({ fcfNegativeYears5y: null, revenueWorstYear5y: null });
    expect(of({ fy: { ...fy, end: holed.map((a) => a.end) } })).toMatchObject({ sharesChange1y: -5.26, sharesChange5y: null });
  });

  test('the dividend: held or raised, cut inside the five years, cut before them, stopped, never paid', () => {
    expect(of({ annualDps: dps({ 2019: 1, 2020: 1, 2021: 1, 2022: 1.1, 2023: 1.1, 2024: 1.2, 2025: 1.2, 2026: 0.3 }) }).dividendCut5y).toBe(false);
    expect(of({ annualDps: dps({ 2019: 1, 2020: 1, 2021: 1, 2022: 1, 2023: 0.5, 2024: 0.5, 2025: 0.5 }) }).dividendCut5y).toBe(true);
    expect(of({ annualDps: dps({ 2017: 2, 2018: 1, 2019: 1, 2020: 1, 2021: 1, 2022: 1, 2023: 1, 2024: 1, 2025: 1 }) }).dividendCut5y).toBe(false);
    expect(of({ annualDps: dps({ 2020: 1, 2021: 1, 2022: 1 }) }).dividendCut5y).toBe(true);
    expect(of({ annualDps: dps({ 2012: 1 }) }).dividendCut5y).toBeNull();
  });

  test('no Stocks file: the ticker, the industry of the feed and nulls', () => {
    const row = coverageOf({ ticker: 'DEMO' }, null, []).quality;
    expect(row).toEqual(['DEMO', ...QUALITY_FIELDS.slice(1).map(() => null)]);
  });
});
