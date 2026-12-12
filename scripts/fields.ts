/// <reference types="bun" />
/// <reference types="node" />
/// <reference lib="esnext" />
/**
 * fields - the one table of the fields of this repo: README.md, `meta.fields` of api/index.json and the hints of the apps that
 * read it all come from here. The properties are named as in the metric registry of Stocks (`name`, `formula`). A field has the
 * same name here, in the column of accounts and in the screener of Stocks
 */

import { COMPOUNDER_DEFS } from 'stocks/src/core/scoring/buy-criteria';

export type FieldDef = { id: string; in: string; name: { en: string; ru: string }; formula: string };
export type GapDef = { id: string; name: { en: string; ru: string } };

const coverage = (id: string, en: string, ru: string, formula: string): FieldDef => ({ id, in: 'coverage', name: { en, ru }, formula });

/** A field of the part `values`: name and formula as in the metric registry of Stocks */
const value = (id: string, en: string, ru: string, formula: string): FieldDef => ({ id, in: 'values', name: { en, ru }, formula });

/** A field of the part `levels`: name and level text come from the pinned criteria of Stocks (COMPOUNDER_DEFS) */
const level = (id: string, en: string, ru: string, formula: string): FieldDef => ({ id, in: 'levels', name: { en, ru }, formula });

/** A column of a table of the ticker file: its name is its id */
const column = (where: string, id: string, formula: string): FieldDef => ({ id, in: `tickers.${where}`, name: { en: id, ru: id }, formula });

const ANNUAL = ['end', 'revenue', 'grossProfit', 'operatingIncome', 'netIncome', 'eps', 'operatingCashFlow', 'capex', 'fcf', 'assets', 'currentLiabilities', 'debt', 'equity', 'cash', 'taxRate'];
const FISCAL_YEARS = ['end', 'revenue', 'netIncome', 'operatingIncome', 'sharesDiluted'];
const QUARTERS = ['end', 'start', 'revenue', 'netIncome', 'operatingIncome', 'cfo', 'capex', 'sharesDiluted', 'debt', 'cash', 'shortTermInvestments', 'minorityInterest', 'preferredStock'];

export const FIELD_DEFS: FieldDef[] = [
  coverage('ticker', 'Ticker', 'Тикер', 'ticker as in the Stocks feed'),
  coverage('name', 'Name', 'Название', 'company name from the Stocks feed'),
  coverage('file', 'Ticker file', 'Файл тикера', "path of the ticker's file from api/, it holds the series the numbers are computed from"),
  coverage('secLayer', 'SEC data', 'Данные SEC', 'true when the Stocks file of the company has fundamentals.sec'),
  coverage('currency', 'Reporting currency', 'Валюта отчётности', 'currency of the SEC amounts'),
  coverage('annualForm', 'Annual form', 'Годовая форма', 'form of the latest annual filing: 10-K, 20-F or 40-F'),
  coverage('fiscalYears', 'Fiscal years', 'Финансовых лет', 'fiscal years in the SEC data (Stocks keeps up to 10)'),
  coverage('quarters', 'Quarters', 'Кварталов', 'quarters in the SEC data (Stocks keeps up to 40)'),
  coverage('annualRows', 'Annual rows', 'Годовых строк', 'rows of fundamentals.annual of the Stocks file'),
  coverage('monthEnds10y', 'Month ends in 10Y', 'Концов месяца за 10 лет', 'month-end closes in the 3653 days up to the last close'),
  coverage('lastFiscalYearEnd', 'Last fiscal year end', 'Конец последнего финансового года', 'end of the newest fiscal year in the SEC data'),
  coverage('lastQuarterEnd', 'Last quarter end', 'Конец последнего квартала', 'end of the newest quarter in the SEC data'),
  coverage('priceAsOf', 'Price date', 'Дата цены', 'asOfDate of the company in the Stocks feed'),
  coverage('gaps', 'Data gaps', 'Пробелы данных', 'ids of GAP_DEFS that hold for the ticker'),
  ...ANNUAL.map((id) => column('annual', id, `column ${id} of fundamentals.annual of the Stocks file`)),
  ...FISCAL_YEARS.map((id) => column('fiscalYears', id, `column ${id} of fundamentals.sec.fy of the Stocks file`)),
  ...QUARTERS.map((id) => column('quarters', id, `column ${id} of fundamentals.sec.quarters of the Stocks file`)),
  value('ticker', 'Ticker', 'Тикер', 'ticker as in the Stocks feed'),
  value("peOwn", "P/E on SEC 12 months", "P/E по 12 месяцам SEC", "last price × diluted weighted shares of the latest known quarter or fiscal year / 12-month net income"),
  value("pFcfOwn", "P/FCF on SEC 12 months", "P/FCF по 12 месяцам SEC", "last price × diluted weighted shares of the latest known quarter or fiscal year / 12-month (CFO - capex)"),
  value("evEbit", "EV/EBIT", "EV/EBIT", "(last price × diluted weighted shares + debt + minority interest + preferred stock - cash - short-term investments) / 12-month operating income"),
  value("evSales", "EV/Sales", "EV/Sales", "(last price × diluted weighted shares + debt + minority interest + preferred stock - cash - short-term investments) / 12-month revenue"),
  value("pePct10y", "P/E percentile in 10 years", "Перцентиль P/E за 10 лет", "share of the monthly P/E values of the last 10 years below today's × 100"),
  value("peVsMedian10y", "P/E to own 10-year median", "P/E к своей медиане за 10 лет", "today's P/E / median of the monthly P/E values of the last 10 years"),
  value("peExpensiveShare10y", "Months with P/E above 25 in 10 years", "Месяцы с P/E выше 25 за 10 лет", "share of the monthly P/E values of the last 10 years above 25 × 100"),
  value("peTrend10y", "P/E trend in 10 years", "Тренд P/E за 10 лет", "(exp(least squares slope of ln(monthly P/E) over the years of the last 10 years) - 1) × 100, % a year"),
  value("pFcfPct10y", "P/FCF percentile in 10 years", "Перцентиль P/FCF за 10 лет", "share of the monthly P/FCF values of the last 10 years below today's × 100"),
  value("pFcfVsMedian10y", "P/FCF to own 10-year median", "P/FCF к своей медиане за 10 лет", "today's P/FCF / median of the monthly P/FCF values of the last 10 years"),
  value("pFcfExpensiveShare10y", "Months with P/FCF above 25 in 10 years", "Месяцы с P/FCF выше 25 за 10 лет", "share of the monthly P/FCF values of the last 10 years above 25 × 100"),
  value("pFcfTrend10y", "P/FCF trend in 10 years", "Тренд P/FCF за 10 лет", "(exp(least squares slope of ln(monthly P/FCF) over the years of the last 10 years) - 1) × 100, % a year"),
  value("capexToCfo5y", "CapEx to operating cash flow 5Y", "Капзатраты к операционному потоку за 5 лет", "sum of capital expenditures of the last 5 fiscal years / sum of their operating cash flow × 100"),
  value("capexToRevenue5y", "CapEx intensity 5Y", "Капиталоёмкость за 5 лет", "sum of capital expenditures of the last 5 fiscal years / sum of their revenue × 100"),
  value("revenueWorstYear10y", "Worst revenue year in 10Y", "Худший год выручки за 10 лет", "minimum of the 10 yearly revenue changes of the last 11 fiscal years, %"),
  value("revenueDownYears10y", "Revenue down years in 10Y", "Лет падения выручки за 10 лет", "count of the last 10 fiscal years whose revenue was below the year before"),
  value("ebitWorstYear10y", "Worst operating income year in 10Y", "Худший год операционной прибыли за 10 лет", "minimum of the 10 yearly operating income changes of the last 11 fiscal years, %; a year after a loss counts as -100"),
  value("opMarginDelta5y", "Operating margin change 5Y", "Изменение операционной маржи за 5 лет", "operating income / revenue × 100 of the latest fiscal year - the same of the fiscal year 5 years earlier, percentage points"),
  value("opMarginDelta10y", "Operating margin change 10Y", "Изменение операционной маржи за 10 лет", "operating income / revenue × 100 of the latest fiscal year - the same of the fiscal year 10 years earlier, percentage points"),
  value("incrementalEbitMargin5y", "Incremental operating margin 5Y", "Приростная операционная маржа за 5 лет", "(operating income FY0 - operating income FY-5) / (revenue FY0 - revenue FY-5) × 100"),
  value("grossMarginStdev10y", "Gross margin spread 10Y", "Разброс валовой маржи за 10 лет", "sample standard deviation of gross profit / revenue × 100 over the last 10 fiscal years, percentage points"),
  value("opMarginStdev10y", "Operating margin spread 10Y", "Разброс операционной маржи за 10 лет", "sample standard deviation of operating income / revenue × 100 over the last 10 fiscal years, percentage points"),
  value("roce", "ROCE", "ROCE", "operating income / (total assets - current liabilities) × 100, latest fiscal year"),
  value("roicMin10y", "Lowest ROIC in 10Y", "Худший ROIC за 10 лет", "minimum over the last 10 fiscal years of operating income × (1 - tax rate) / (debt + equity - cash) × 100, each by its year end"),
  value("revenueGrowth10y", "Revenue growth 10Y", "Рост выручки за 10 лет", "((revenue FY0 / revenue FY-10)^(1/10) - 1) × 100"),
  value("franchiseChecks10y", "Franchise checks passed (10Y)", "Пройдено проверок франшизы (10 лет)", "count of: roicMin10y >= 12; capexToCfo5y <= 25; grossMarginStdev10y <= 3 (without gross margin: opMarginStdev10y <= 5); sharesChange5y <= 0; no debt or netDebtToEbitda (else lease adjusted) <= 2"),
  level('ticker', 'Ticker', 'Тикер', 'ticker as in the Stocks feed'),
  ...COMPOUNDER_DEFS.map((d) => level(d.id, d.name.en, d.name.ru, `integer level of the criterion from the pinned Stocks code, null = no data or not applicable; ${d.levels ? d.levels : d.tip.en}`)),
  column('yearly10y', 'end', 'end of the fiscal year the change is for'),
  column('yearly10y', 'revenueChangePct', 'revenue of that fiscal year against the year before, % (a year after a zero or negative revenue is -100)'),
  column('yearly10y', 'operatingIncomeChangePct', 'operating income of that fiscal year against the year before, % (a year after a loss is -100)'),
  column('monthly10y', 'date', 'month-end date'),
  column('monthly10y', 'close', 'closing price of that day'),
  column('monthly10y', 'pe', "P/E of that month end on the SEC 12 months known then (Stocks ownHistorySeries), 2 decimals; null where there is no series"),
  column('monthly10y', 'pFcf', "P/FCF of that month end on the SEC 12 months known then, 2 decimals; null where there is no series"),
  column('monthly10y', 'evEbit', "EV/EBIT of that month end on the SEC 12 months known then, 2 decimals; null where there is no series"),
  column('monthly10y', 'evSales', "EV/Sales of that month end on the SEC 12 months known then, 2 decimals; null where there is no series"),
];

export const GAP_DEFS: GapDef[] = [
  { id: 'noSecLayer', name: { en: 'No SEC data in Stocks', ru: 'В Stocks нет данных SEC' } },
  { id: 'notUsd', name: { en: 'Amounts are not in USD: valuation against own history is not computed', ru: 'Суммы не в долларах: оценка против своей истории не считается' } },
  { id: 'foreignForm', name: { en: 'Annual form 20-F or 40-F: valuation against own history is not computed', ru: 'Годовая форма 20-F или 40-F: оценка против своей истории не считается' } },
  { id: 'noQuarters', name: { en: 'No quarterly data', ru: 'Нет квартальных данных' } },
  { id: 'fiscalYearsBelow10', name: { en: 'Fewer than 10 fiscal years', ru: 'Меньше 10 финансовых лет' } },
  { id: 'quartersBelow40', name: { en: 'Fewer than 40 quarters', ru: 'Меньше 40 кварталов' } },
  { id: 'monthEndsBelow96', name: { en: 'Fewer than 96 month ends in 10 years', ru: 'Меньше 96 концов месяца за 10 лет' } },
];
