/// <reference types="bun" />
/// <reference types="node" />
/// <reference lib="esnext" />
/**
 * fields - the one table of the fields of this repo: README.md, `meta.fields` of api/index.json and the hints of the apps that
 * read it all come from here. The properties are named as in the metric registry of Stocks (`name`, `formula`). A field has the
 * same name here, in the column of accounts and in the screener of Stocks
 */

export type FieldDef = { id: string; in: string; name: { en: string; ru: string }; formula: string };
export type GapDef = { id: string; name: { en: string; ru: string } };

const coverage = (id: string, en: string, ru: string, formula: string): FieldDef => ({ id, in: 'coverage', name: { en, ru }, formula });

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
  column('monthly10y', 'date', 'month-end date'),
  column('monthly10y', 'close', 'closing price of that day'),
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
