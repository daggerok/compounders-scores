/// <reference types="bun" />
/// <reference types="node" />
/// <reference lib="esnext" />
/**
 * fields - the one table of the fields of this repo: README.md, `meta.fields` of api/index.json and the hints of the apps that
 * read it all come from here. The properties are named as in the metric registry of Stocks (`name`, `formula`). A field has the
 * same name here, in the column of accounts and in the screener of Stocks
 */

import { COMPOUNDER_DEFS } from 'stocks/src/core/scoring/buy-criteria';

/** A text in both languages of the apps: English is the fallback */
export type Text = { en: string; ru: string };
export type FieldDef = { id: string; in: string; name: { en: string; ru: string }; formula: Text };
export type GapDef = { id: string; name: { en: string; ru: string } };

const coverage = (id: string, en: string, ru: string, formula: Text): FieldDef => ({ id, in: 'coverage', name: { en, ru }, formula });

/** A field of the part `values`: name and formula as in the metric registry of Stocks */
const value = (id: string, en: string, ru: string, formula: Text): FieldDef => ({ id, in: 'values', name: { en, ru }, formula });

/** A field of the part `levels`: name and level text come from the pinned criteria of Stocks (COMPOUNDER_DEFS) */
const level = (id: string, en: string, ru: string, formula: Text): FieldDef => ({ id, in: 'levels', name: { en, ru }, formula });

/** A field of the part `rating`: the numbers the accounts rating reads, computed from the tables of the ticker file */
const rated = (id: string, en: string, ru: string, formula: Text): FieldDef => ({ id, in: 'rating', name: { en, ru }, formula });

/** A field of the part `quality`: what the quality screener of accounts reads */
const screened = (id: string, en: string, ru: string, formula: Text): FieldDef => ({ id, in: 'quality', name: { en, ru }, formula });

/** A column of a table of the ticker file: its name is its id */
const column = (where: string, id: string, formula: Text): FieldDef => ({ id, in: `tickers.${where}`, name: { en: id, ru: id }, formula });

/** The formula of a field in English and Russian */
const t = (en: string, ru: string): Text => ({ en, ru });

const ANNUAL = ['end', 'revenue', 'grossProfit', 'operatingIncome', 'netIncome', 'eps', 'operatingCashFlow', 'capex', 'fcf', 'assets', 'currentLiabilities', 'debt', 'equity', 'cash', 'taxRate'];
const FISCAL_YEARS = ['end', 'revenue', 'netIncome', 'operatingIncome', 'epsDiluted', 'sharesDiluted', 'buybacks', 'dividendsPaid', 'interestExpense'];
const QUARTERS = ['end', 'start', 'revenue', 'netIncome', 'operatingIncome', 'cfo', 'capex', 'epsDiluted', 'sharesDiluted', 'debt', 'cash', 'shortTermInvestments', 'minorityInterest', 'preferredStock'];

export const FIELD_DEFS: FieldDef[] = [
  coverage('ticker', 'Ticker', 'Тикер', t('ticker as in the Stocks feed', 'тикер как в ленте Stocks')),
  coverage('name', 'Name', 'Название', t('company name from the Stocks feed', 'название компании из ленты Stocks')),
  coverage('file', 'Ticker file', 'Файл тикера', t("path of the ticker's file from api/, it holds the series the numbers are computed from", 'путь к файлу тикера от api/, в нём ряды, по которым считаются числа')),
  coverage('secLayer', 'SEC data', 'Данные SEC', t('true when the Stocks file of the company has fundamentals.sec', 'true, когда в файле компании в Stocks есть fundamentals.sec')),
  coverage('currency', 'Reporting currency', 'Валюта отчётности', t('currency of the SEC amounts', 'валюта сумм SEC')),
  coverage('annualForm', 'Annual form', 'Годовая форма', t('form of the latest annual filing: 10-K, 20-F or 40-F', 'форма последнего годового отчёта: 10-K, 20-F или 40-F')),
  coverage('fiscalYears', 'Fiscal years', 'Финансовых лет', t('fiscal years in the SEC data (Stocks keeps up to 10)', 'финансовые годы в данных SEC (Stocks хранит до 10)')),
  coverage('quarters', 'Quarters', 'Кварталов', t('quarters in the SEC data (Stocks keeps up to 40)', 'кварталы в данных SEC (Stocks хранит до 40)')),
  coverage('annualRows', 'Annual rows', 'Годовых строк', t('rows of fundamentals.annual of the Stocks file', 'строки fundamentals.annual файла Stocks')),
  coverage('monthEnds10y', 'Month ends in 10Y', 'Концов месяца за 10 лет', t('month-end closes in the 3653 days up to the last close', 'закрытия на конец месяца за 3653 дня до последнего закрытия')),
  coverage('lastFiscalYearEnd', 'Last fiscal year end', 'Конец последнего финансового года', t('end of the newest fiscal year in the SEC data', 'конец самого нового финансового года в данных SEC')),
  coverage('lastQuarterEnd', 'Last quarter end', 'Конец последнего квартала', t('end of the newest quarter in the SEC data', 'конец самого нового квартала в данных SEC')),
  coverage('priceAsOf', 'Price date', 'Дата цены', t('asOfDate of the company in the Stocks feed', 'asOfDate компании в ленте Stocks')),
  coverage('gaps', 'Data gaps', 'Пробелы данных', t('ids of GAP_DEFS that hold for the ticker', 'id из GAP_DEFS, которые верны для тикера')),
  ...ANNUAL.map((id) => column('annual', id, t(`column ${id} of fundamentals.annual of the Stocks file`, `столбец ${id} fundamentals.annual файла Stocks`))),
  ...FISCAL_YEARS.map((id) => column('fiscalYears', id, t(`column ${id} of fundamentals.sec.fy of the Stocks file`, `столбец ${id} fundamentals.sec.fy файла Stocks`))),
  ...QUARTERS.map((id) => column('quarters', id, t(`column ${id} of fundamentals.sec.quarters of the Stocks file`, `столбец ${id} fundamentals.sec.quarters файла Stocks`))),
  value('ticker', 'Ticker', 'Тикер', t('ticker as in the Stocks feed', 'тикер как в ленте Stocks')),
  value("peOwn", "P/E on SEC 12 months", "P/E по 12 месяцам SEC", t('last price × diluted weighted shares of the latest known quarter or fiscal year / 12-month net income; null when the newest quarter of the 12 months ended more than 200 days before the last close', 'последняя цена × разводнённое средневзвешенное число акций последнего известного квартала или финансового года / чистая прибыль за 12 месяцев; null, если последний квартал этих 12 месяцев закончился больше чем за 200 дней до последней цены закрытия')),
  value("pFcfOwn", "P/FCF on SEC 12 months", "P/FCF по 12 месяцам SEC", t('last price × diluted weighted shares of the latest known quarter or fiscal year / 12-month (CFO - capex); null when the newest quarter of the 12 months ended more than 200 days before the last close', 'последняя цена × разводнённое средневзвешенное число акций последнего известного квартала или финансового года / (операционный поток - капзатраты) за 12 месяцев; null, если последний квартал этих 12 месяцев закончился больше чем за 200 дней до последней цены закрытия')),
  value("evEbit", "EV/EBIT", "EV/EBIT", t('(last price × diluted weighted shares + debt + minority interest + preferred stock - cash - short-term investments) / 12-month operating income; null when the newest quarter of the 12 months ended more than 200 days before the last close', '(последняя цена × разводнённое средневзвешенное число акций + долг + доля меньшинства + привилегированные акции - деньги - краткосрочные инвестиции) / операционная прибыль за 12 месяцев; null, если последний квартал этих 12 месяцев закончился больше чем за 200 дней до последней цены закрытия')),
  value("evSales", "EV/Sales", "EV/Sales", t('(last price × diluted weighted shares + debt + minority interest + preferred stock - cash - short-term investments) / 12-month revenue; null when the newest quarter of the 12 months ended more than 200 days before the last close', '(последняя цена × разводнённое средневзвешенное число акций + долг + доля меньшинства + привилегированные акции - деньги - краткосрочные инвестиции) / выручка за 12 месяцев; null, если последний квартал этих 12 месяцев закончился больше чем за 200 дней до последней цены закрытия')),
  value("pePct10y", "P/E percentile in 10 years", "Перцентиль P/E за 10 лет", t("share of the monthly P/E values of the last 10 years below today's × 100", 'доля месячных значений P/E за последние 10 лет ниже сегодняшнего × 100')),
  value("peVsMedian10y", "P/E to own 10-year median", "P/E к своей медиане за 10 лет", t("today's P/E / median of the monthly P/E values of the last 10 years", 'сегодняшний P/E / медиана месячных значений P/E за последние 10 лет')),
  value("peExpensiveShare10y", "Months with P/E above 25 in 10 years", "Месяцы с P/E выше 25 за 10 лет", t('share of the monthly P/E values of the last 10 years above 25 × 100', 'доля месячных значений P/E за последние 10 лет выше 25 × 100')),
  value("peTrend10y", "P/E trend in 10 years", "Тренд P/E за 10 лет", t('(exp(least squares slope of ln(monthly P/E) over the years of the last 10 years) - 1) × 100, % a year', '(exp(наклон по методу наименьших квадратов ln(месячного P/E) по годам последних 10 лет) - 1) × 100, % в год')),
  value("pFcfPct10y", "P/FCF percentile in 10 years", "Перцентиль P/FCF за 10 лет", t("share of the monthly P/FCF values of the last 10 years below today's × 100", 'доля месячных значений P/FCF за последние 10 лет ниже сегодняшнего × 100')),
  value("pFcfVsMedian10y", "P/FCF to own 10-year median", "P/FCF к своей медиане за 10 лет", t("today's P/FCF / median of the monthly P/FCF values of the last 10 years", 'сегодняшний P/FCF / медиана месячных значений P/FCF за последние 10 лет')),
  value("pFcfExpensiveShare10y", "Months with P/FCF above 25 in 10 years", "Месяцы с P/FCF выше 25 за 10 лет", t('share of the monthly P/FCF values of the last 10 years above 25 × 100', 'доля месячных значений P/FCF за последние 10 лет выше 25 × 100')),
  value("pFcfTrend10y", "P/FCF trend in 10 years", "Тренд P/FCF за 10 лет", t('(exp(least squares slope of ln(monthly P/FCF) over the years of the last 10 years) - 1) × 100, % a year', '(exp(наклон по методу наименьших квадратов ln(месячного P/FCF) по годам последних 10 лет) - 1) × 100, % в год')),
  value("capexToCfo5y", "CapEx to operating cash flow 5Y", "Капзатраты к операционному потоку за 5 лет", t('sum of capital expenditures of the last 5 fiscal years / sum of their operating cash flow × 100', 'сумма капитальных затрат за последние 5 финансовых лет / сумма их операционного потока × 100')),
  value("capexToRevenue5y", "CapEx intensity 5Y", "Капиталоёмкость за 5 лет", t('sum of capital expenditures of the last 5 fiscal years / sum of their revenue × 100', 'сумма капитальных затрат за последние 5 финансовых лет / сумма их выручки × 100')),
  value("revenueWorstYear10y", "Worst revenue year in 10Y", "Худший год выручки за 10 лет", t('minimum of the 10 yearly revenue changes of the last 11 fiscal years, %', 'минимум из 10 годовых изменений выручки за последние 11 финансовых лет, %')),
  value("revenueDownYears10y", "Revenue down years in 10Y", "Лет падения выручки за 10 лет", t('count of the last 10 fiscal years whose revenue was below the year before', 'число из последних 10 финансовых лет, в которых выручка была ниже, чем годом ранее')),
  value("ebitWorstYear10y", "Worst operating income year in 10Y", "Худший год операционной прибыли за 10 лет", t('minimum of the 10 yearly operating income changes of the last 11 fiscal years, %; a year after a loss counts as -100', 'минимум из 10 годовых изменений операционной прибыли за последние 11 финансовых лет, %; год после убытка считается как -100')),
  value("opMarginDelta5y", "Operating margin change 5Y", "Изменение операционной маржи за 5 лет", t('operating income / revenue × 100 of the latest fiscal year - the same of the fiscal year 5 years earlier, percentage points', 'операционная прибыль / выручка × 100 последнего финансового года - то же за финансовый год 5 лет назад, процентные пункты')),
  value("opMarginDelta10y", "Operating margin change 10Y", "Изменение операционной маржи за 10 лет", t('operating income / revenue × 100 of the latest fiscal year - the same of the fiscal year 10 years earlier, percentage points', 'операционная прибыль / выручка × 100 последнего финансового года - то же за финансовый год 10 лет назад, процентные пункты')),
  value("incrementalEbitMargin5y", "Incremental operating margin 5Y", "Приростная операционная маржа за 5 лет", t('(operating income FY0 - operating income FY-5) / (revenue FY0 - revenue FY-5) × 100', '(операционная прибыль FY0 - операционная прибыль FY-5) / (выручка FY0 - выручка FY-5) × 100')),
  value("grossMarginStdev10y", "Gross margin spread 10Y", "Разброс валовой маржи за 10 лет", t('sample standard deviation of gross profit / revenue × 100 over the last 10 fiscal years, percentage points', 'выборочное стандартное отклонение валовой прибыли / выручки × 100 за последние 10 финансовых лет, процентные пункты')),
  value("opMarginStdev10y", "Operating margin spread 10Y", "Разброс операционной маржи за 10 лет", t('sample standard deviation of operating income / revenue × 100 over the last 10 fiscal years, percentage points', 'выборочное стандартное отклонение операционной прибыли / выручки × 100 за последние 10 финансовых лет, процентные пункты')),
  value("roce", "ROCE", "ROCE", t('operating income / (total assets - current liabilities) × 100, latest fiscal year', 'операционная прибыль / (активы - краткосрочные обязательства) × 100, последний финансовый год')),
  value("roicMin10y", "Lowest ROIC in 10Y", "Худший ROIC за 10 лет", t('minimum over the last 10 fiscal years of operating income × (1 - tax rate) / (debt + equity - cash) × 100, each by its year end', 'минимум за последние 10 финансовых лет от операционной прибыли × (1 - налоговая ставка) / (долг + капитал - деньги) × 100, каждый по концу своего года')),
  value("revenueGrowth10y", "Revenue growth 10Y", "Рост выручки за 10 лет", t('((revenue FY0 / revenue FY-10)^(1/10) - 1) × 100', '((выручка FY0 / выручка FY-10)^(1/10) - 1) × 100')),
  value("franchiseChecks10y", "Franchise checks passed (10Y)", "Пройдено проверок франшизы (10 лет)", t('count of: roicMin10y >= 12; capexToCfo5y <= 25; grossMarginStdev10y <= 3 (without gross margin: opMarginStdev10y <= 5); sharesChange5y <= 0; no debt or netDebtToEbitda (else lease adjusted) <= 2', 'число выполненных условий: roicMin10y >= 12; capexToCfo5y <= 25; grossMarginStdev10y <= 3 (без валовой маржи: opMarginStdev10y <= 5); sharesChange5y <= 0; нет долга или netDebtToEbitda (иначе с поправкой на аренду) <= 2')),
  level('ticker', 'Ticker', 'Тикер', t('ticker as in the Stocks feed', 'тикер как в ленте Stocks')),
  ...COMPOUNDER_DEFS.map((d) => level(d.id, d.name.en, d.name.ru, t(`integer level of the criterion from the pinned Stocks code, null = no data or not applicable; ${d.levels ? d.levels : d.tip.en}`, `целый уровень критерия из закреплённого кода Stocks, null = нет данных или не применимо; ${d.levels ? d.levels : d.tip.ru}`))),
  rated('ticker', 'Ticker', 'Тикер', t('ticker as in the Stocks feed', 'тикер как в ленте Stocks')),
  rated('epsGrowthTtm', 'EPS growth TTM', 'Рост EPS TTM', t('(diluted EPS of the last 4 quarters / diluted EPS of the 4 quarters a year before - 1) × 100, as TradingView does; quarter EPS = epsDiluted of the quarter, a fourth quarter without its own value = epsDiluted of the fiscal year - the first three quarters of that year; null without 8 quarters in a row with EPS or when the earlier EPS is not above 0 (a sum that rounds to 0 at 4 decimals is 0); null when the newest quarter ended more than 200 days before the price date', '(разводнённый EPS последних 4 кварталов / разводнённый EPS 4 кварталов годом ранее - 1) × 100, как у TradingView; EPS квартала = epsDiluted квартала, у четвёртого квартала без своего значения = epsDiluted финансового года - первые три квартала этого года; null без 8 кварталов подряд с EPS или когда прежний EPS не больше 0 (сумма, которая округляется до 0 на 4 знаках, это 0); null, если последний квартал закончился больше чем за 200 дней до даты цены')),
  rated('epsGrowthLy', 'EPS growth last year', 'Рост EPS за последний год', t('(annual EPS of the latest fiscal year / annual EPS of the year before - 1) × 100; null without 2 fiscal years in a row or when the earlier EPS is not above 0 (a value that rounds to 0 at 4 decimals is 0)', '(годовой EPS последнего финансового года / годовой EPS предыдущего - 1) × 100; null без 2 финансовых лет подряд или когда прежний EPS не больше 0 (значение, которое округляется до 0 на 4 знаках, это 0)')),
  rated('netMarginTtm', 'Net profit margin TTM', 'Чистая маржа TTM', t('net income / revenue × 100 over the last 4 quarters in a row, for a foreign company with annual reports only the 12 months of Yahoo; null when the newest quarter ended more than 200 days before the price date', 'чистая прибыль / выручка × 100 за последние 4 квартала подряд, у иностранной компании только с годовыми отчётами 12 месяцев из Yahoo; null, если последний квартал закончился больше чем за 200 дней до даты цены')),
  rated('netMargin5y', 'Net profit margin 5Y', 'Чистая маржа за 5 лет', t('sum of net income of the last 5 fiscal years / sum of their revenue × 100', 'сумма чистой прибыли за последние 5 финансовых лет / сумма их выручки × 100')),
  rated('grossMargin5y', 'Gross margin 5Y', 'Валовая маржа за 5 лет', t('sum of gross profit of the last 5 fiscal years / sum of their revenue × 100', 'сумма валовой прибыли за последние 5 финансовых лет / сумма их выручки × 100')),
  rated('fcfMargin5y', 'Free cash flow margin 5Y', 'Маржа свободного потока за 5 лет', t('sum of free cash flow of the last 5 fiscal years / sum of their revenue × 100', 'сумма свободного денежного потока за последние 5 финансовых лет / сумма их выручки × 100')),
  rated('capexToRevenueTtm', 'CapEx intensity TTM', 'Капиталоёмкость TTM', t('capital expenditures / revenue × 100 over the last 4 quarters in a row, for a foreign company with annual reports only the 12 months of Yahoo; null when a quarter has negative capital expenditures or the newest quarter ended more than 200 days before the price date', 'капитальные затраты / выручка × 100 за последние 4 квартала подряд, у иностранной компании только с годовыми отчётами 12 месяцев из Yahoo; null, если в каком-то квартале капзатраты отрицательные или последний квартал закончился больше чем за 200 дней до даты цены')),
  rated('roce5y', 'ROCE 5Y average', 'Средний ROCE за 5 лет', t('mean over the last 5 fiscal years of operating income × (1 - tax rate) / (total assets - current liabilities) × 100 (a tax rate below 0 or above 0.5 counts as 0.21)', 'среднее за последние 5 финансовых лет от операционной прибыли × (1 - налоговая ставка) / (активы - краткосрочные обязательства) × 100 (ставка ниже 0 или выше 0.5 считается как 0.21)')),
  rated('roe5y', 'ROE 5Y average', 'Средний ROE за 5 лет', t('mean over the last 5 fiscal years of net income / equity × 100 (equity above 0)', 'среднее за последние 5 финансовых лет от чистой прибыли / капитала × 100 (капитал больше 0)')),
  rated('roic5y', 'ROIC 5Y average', 'Средний ROIC за 5 лет', t('mean over the last 5 fiscal years of operating income × (1 - tax rate) / (debt + equity - cash) × 100, each by its year end (a tax rate below 0 or above 0.5 counts as 0.21)', 'среднее за последние 5 финансовых лет от операционной прибыли × (1 - налоговая ставка) / (долг + капитал - деньги) × 100, каждый по концу своего года (ставка ниже 0 или выше 0.5 считается как 0.21)')),
  screened('ticker', 'Ticker', 'Тикер', t('ticker as in the Stocks feed', 'тикер как в ленте Stocks')),
  screened('industry', 'Industry', 'Отрасль', t('industry of the company in the Stocks feed', 'отрасль компании в ленте Stocks')),
  screened('fcfNegativeYears5y', 'Years without free cash flow in 5Y', 'Лет без свободного потока за 5 лет', t('how many of the last 5 fiscal years had free cash flow at or below 0; null without 5 fiscal years in a row', 'сколько из последних 5 финансовых лет имели свободный поток не выше 0; null без 5 финансовых лет подряд')),
  screened('fcfPayout', 'FCF payout', 'Доля FCF на дивиденды', t('fcfPayout of the Stocks feed: dividends paid / free cash flow × 100, latest fiscal year; null when free cash flow is not above 0 or no dividends are reported', 'fcfPayout ленты Stocks: выплаченные дивиденды / свободный поток × 100, последний финансовый год; null, когда поток не выше 0 или дивиденды не отражены')),
  screened('operatingMargin', 'Operating margin', 'Операционная маржа', t('operatingMargin of the Stocks feed: operating income / revenue × 100, 12 months', 'operatingMargin ленты Stocks: операционная прибыль / выручка × 100, 12 месяцев')),
  screened('revenueWorstYear5y', 'Worst revenue year in 5Y', 'Худший год выручки за 5 лет', t('minimum of the 5 yearly revenue changes of the last 6 fiscal years, %', 'минимум из 5 годовых изменений выручки за последние 6 финансовых лет, %')),
  screened('grossMarginDrop5y', 'Gross margin below its 5Y best', 'Валовая маржа ниже лучшей за 5 лет', t('gross margin of the latest fiscal year - the highest of the last 5 fiscal years, percentage points (0 = the latest year is the best)', 'валовая маржа последнего финансового года - самая высокая за последние 5 финансовых лет, процентные пункты (0 = последний год лучший)')),
  screened('sharesChange1y', 'Share count change 1Y', 'Изменение числа акций за год', t('diluted shares of the latest fiscal year / the year before - 1, %, split restated', 'разводнённые акции последнего финансового года / года до него - 1, %, с учётом сплитов')),
  screened('sharesChange5y', 'Share count change over 5Y', 'Изменение числа акций за 5 лет', t('diluted shares of the latest fiscal year / 5 fiscal years earlier - 1, % over the whole period, split restated', 'разводнённые акции последнего финансового года / 5 финансовых лет назад - 1, % за весь период, с учётом сплитов')),
  screened('dividendCut5y', 'Dividend cut in 5 years', 'Сокращение дивиденда за 5 лет', t('true when a complete calendar year of the last 5 paid more than 10% less than its base year and the next year did not come back; a stopped dividend is a cut; null without a dividend in the window', 'true, когда полный календарный год из последних 5 выплатил более чем на 10% меньше базового года и следующий год не вернулся; прекращённый дивиденд - сокращение; null без дивидендов в окне')),
  column('yearly10y', 'end', t('end of the fiscal year the change is for', 'конец финансового года, для которого изменение')),
  column('yearly10y', 'revenueChangePct', t('revenue of that fiscal year against the year before, % (a year after a zero or negative revenue is -100)', 'выручка этого финансового года к предыдущему, % (год после нулевой или отрицательной выручки равен -100)')),
  column('yearly10y', 'operatingIncomeChangePct', t('operating income of that fiscal year against the year before, % (a year after a loss is -100)', 'операционная прибыль этого финансового года к предыдущему, % (год после убытка равен -100)')),
  column('monthly10y', 'date', t('month-end date', 'дата конца месяца')),
  column('monthly10y', 'close', t('closing price of that day', 'цена закрытия этого дня')),
  column('monthly10y', 'pe', t('P/E of that month end on the SEC 12 months known then (Stocks ownHistorySeries), 2 decimals; null where there is no series', 'P/E на конец этого месяца по 12 месяцам SEC, известным тогда (Stocks ownHistorySeries), 2 знака; null, где нет ряда')),
  column('monthly10y', 'pFcf', t('P/FCF of that month end on the SEC 12 months known then, 2 decimals; null where there is no series', 'P/FCF на конец этого месяца по 12 месяцам SEC, известным тогда, 2 знака; null, где нет ряда')),
  column('monthly10y', 'evEbit', t('EV/EBIT of that month end on the SEC 12 months known then, 2 decimals; null where there is no series', 'EV/EBIT на конец этого месяца по 12 месяцам SEC, известным тогда, 2 знака; null, где нет ряда')),
  column('monthly10y', 'evSales', t('EV/Sales of that month end on the SEC 12 months known then, 2 decimals; null where there is no series', 'EV/Sales на конец этого месяца по 12 месяцам SEC, известным тогда, 2 знака; null, где нет ряда')),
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
