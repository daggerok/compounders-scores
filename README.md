# compounders-scores

What the Stocks feed holds, for each of its tickers, to compute the compounder measures from, as plain JSON files published
by GitHub Pages straight from this repo:
https://daggerok.github.io/compounders-scores/api/index.json

This repo holds one heavy data item and nothing else: its data under `api/`, the Bun script that rebuilds it and its checks.
This README is its only markdown file and its whole documentation (`bun run check` fails otherwise)

## Scope

This repo holds every number computed per stock from the Stocks feed (`../Stocks`), in parts: `coverage`, `values`, `levels`, `rating` and `quality` under `api/`, plus one file a ticker in `api/tickers`.
ETFs are not part of it: a fund has no EPS, margins or ROE, so its numbers belong to a separate `etfs-*` data set.
A new per-stock number is added here as a new part or new fields, not as a new repo.
The name `compounders-scores` is narrower than this scope; renaming the repo (to `stocks-scores`) is a separate decision, postponed.

## Use it

Run `bun install` once after cloning. Every command works from any folder of this repo

| I want to | Do |
|---|---|
| Refresh a few tickers | `bun scripts/update-data.ts TSM ASML AVGO V MA MSFT AAPL FINV` (the same: `TICKERS="TSM ASML AVGO V MA MSFT AAPL FINV" bun scripts/update-data.ts`) |
| Refresh every ticker of the Stocks feed | `bun scripts/update-data.ts 2>&1 \| tee logs/update-data.log` |
| Save and send what changed | `bun scripts/data-commit.ts api` (the check, then the commit `chore(data): update data` and the push; Pages follows by itself) |

Open in a browser:
- https://daggerok.github.io/compounders-scores/api/index.json - the permanent address, it names every file
- https://daggerok.github.io/compounders-scores/api/coverage.json - one row a ticker: what Stocks has for it and its data gaps
- https://daggerok.github.io/compounders-scores/api/values.json - one row a ticker: its 26 values (own-history valuation and compounder measures), null where Stocks lacks the data
- https://daggerok.github.io/compounders-scores/api/rating.json - one row a ticker: the ten numbers of the accounts rating "Top dividend stocks" (growth, margins, returns on capital), computed from the ticker files, null where the data is missing
- https://daggerok.github.io/compounders-scores/api/quality.json - one row a ticker: the numbers of the accounts quality screener (free cash flow, margins, share count, dividend cuts, industry) that no other part has
- https://daggerok.github.io/compounders-scores/api/levels.json - one row a ticker: the nine criterion levels (whole numbers), null where the criterion has no data or does not apply
- https://daggerok.github.io/compounders-scores/api/tickers/MA.json - the series of one ticker

## What the data is

For each ticker of the Stocks feed: what Stocks holds to compute the compounder measures from (its SEC fiscal years and
quarters, its annual rows, its month-end closes of the last 10 years), one row a ticker, plus a file a ticker with those
series. The tickers are inputs: nothing here calls a ticker a compounder, no ticker has to pass anything. The measures
themselves come in the part `values` (26 numbers a ticker, computed from the series with the pinned code of Stocks); the part `levels` turns them into nine whole-number levels with the same pinned code (table "Levels: what a number means" below)

## Shape and fields

`api/index.json` -> the parts `coverage` (`api/coverage.json`, one row a ticker, sorted by `ticker`, one row a line; its field
`file` names the ticker file) and `values` (`api/values.json`, one row a ticker, the 26 values) and `levels` (`api/levels.json`, one row a ticker, the nine levels; `meta.defs` of the index holds the nine definitions in the shape of `defs` of `criteria.json` of Stocks: icon, id, group, reads, range, name, tip, levels text). Numbers that depend on the price live only in `values` and `levels` -> `api/tickers/<T>.json`. A ticker file holds `source` (the Stocks file, its currency, annual
form and taxonomy), `gaps` and five tables `annual`, `fiscalYears`, `quarters`, `yearly10y`, `monthly10y`, each as `fields` and `rows`
(newest first as in Stocks, so is `yearly10y` (up to 10 yearly changes of revenue and operating income); `monthly10y` oldest first, only closed months). A foreign company with annual reports only may also have `yahooTtm` (its last 12 months from Yahoo). It holds no run time, price or price date: a ticker
file changes only when the filings change or a month closes. The same table is `meta.fields` of `api/index.json` and the
source of the hints of the apps. In `meta.fields` the `name` and the `formula` of a field are `{ en, ru }` texts

A field has the same name here, in the column of accounts and in the screener of Stocks

| Field | Where | Name | How it is computed |
|---|---|---|---|
| `ticker` | coverage | Ticker | ticker as in the Stocks feed |
| `name` | coverage | Name | company name from the Stocks feed |
| `file` | coverage | Ticker file | path of the ticker's file from api/, it holds the series the numbers are computed from |
| `secLayer` | coverage | SEC data | true when the Stocks file of the company has fundamentals.sec |
| `currency` | coverage | Reporting currency | currency of the SEC amounts |
| `annualForm` | coverage | Annual form | form of the latest annual filing: 10-K, 20-F or 40-F |
| `fiscalYears` | coverage | Fiscal years | fiscal years in the SEC data (Stocks keeps up to 10) |
| `quarters` | coverage | Quarters | quarters in the SEC data (Stocks keeps up to 40) |
| `annualRows` | coverage | Annual rows | rows of fundamentals.annual of the Stocks file |
| `monthEnds10y` | coverage | Month ends in 10Y | month-end closes in the 3653 days up to the last close |
| `lastFiscalYearEnd` | coverage | Last fiscal year end | end of the newest fiscal year in the SEC data |
| `lastQuarterEnd` | coverage | Last quarter end | end of the newest quarter in the SEC data |
| `priceAsOf` | coverage | Price date | asOfDate of the company in the Stocks feed |
| `gaps` | coverage | Data gaps | ids of GAP_DEFS that hold for the ticker |
| `ticker` | rating | Ticker | ticker as in the Stocks feed |
| `epsGrowthTtm` | rating | EPS growth TTM | (diluted EPS of the last 4 quarters / diluted EPS of the 4 quarters a year before - 1) × 100, as TradingView does; quarter EPS = epsDiluted of the quarter, a fourth quarter without its own value = epsDiluted of the fiscal year - the first three quarters of that year; null without 8 quarters in a row with EPS or when the earlier EPS is not above 0 (a sum that rounds to 0 at 4 decimals is 0); null when the newest quarter ended more than 200 days before the price date |
| `epsGrowthLy` | rating | EPS growth last year | (annual EPS of the latest fiscal year / annual EPS of the year before - 1) × 100; null without 2 fiscal years in a row or when the earlier EPS is not above 0 (a value that rounds to 0 at 4 decimals is 0) |
| `netMarginTtm` | rating | Net profit margin TTM | net income / revenue × 100 over the last 4 quarters in a row, for a foreign company with annual reports only the 12 months of Yahoo; null when the newest quarter ended more than 200 days before the price date |
| `netMargin5y` | rating | Net profit margin 5Y | sum of net income of the last 5 fiscal years / sum of their revenue × 100 |
| `grossMargin5y` | rating | Gross margin 5Y | sum of gross profit of the last 5 fiscal years / sum of their revenue × 100 |
| `fcfMargin5y` | rating | Free cash flow margin 5Y | sum of free cash flow of the last 5 fiscal years / sum of their revenue × 100 |
| `capexToRevenueTtm` | rating | CapEx intensity TTM | capital expenditures / revenue × 100 over the last 4 quarters in a row, for a foreign company with annual reports only the 12 months of Yahoo; null when a quarter has negative capital expenditures or the newest quarter ended more than 200 days before the price date |
| `roce5y` | rating | ROCE 5Y average | mean over the last 5 fiscal years of operating income × (1 - tax rate) / (total assets - current liabilities) × 100 (a tax rate below 0 or above 0.5 counts as 0.21) |
| `roe5y` | rating | ROE 5Y average | mean over the last 5 fiscal years of net income / equity × 100 (equity above 0) |
| `roic5y` | rating | ROIC 5Y average | mean over the last 5 fiscal years of operating income × (1 - tax rate) / (debt + equity - cash) × 100, each by its year end (a tax rate below 0 or above 0.5 counts as 0.21) |
| `ticker` | quality | Ticker | ticker as in the Stocks feed |
| `industry` | quality | Industry | industry of the company in the Stocks feed |
| `fcfNegativeYears5y` | quality | Years without free cash flow in 5Y | how many of the last 5 fiscal years had free cash flow at or below 0; null without 5 fiscal years in a row |
| `fcfPayout` | quality | FCF payout | fcfPayout of the Stocks feed: dividends paid / free cash flow × 100, latest fiscal year; null when free cash flow is not above 0 or no dividends are reported |
| `operatingMargin` | quality | Operating margin | operatingMargin of the Stocks feed: operating income / revenue × 100, 12 months |
| `revenueWorstYear5y` | quality | Worst revenue year in 5Y | minimum of the 5 yearly revenue changes of the last 6 fiscal years, % |
| `grossMarginDrop5y` | quality | Gross margin below its 5Y best | gross margin of the latest fiscal year - the highest of the last 5 fiscal years, percentage points (0 = the latest year is the best) |
| `sharesChange1y` | quality | Share count change 1Y | diluted shares of the latest fiscal year / the year before - 1, %, split restated |
| `sharesChange5y` | quality | Share count change over 5Y | diluted shares of the latest fiscal year / 5 fiscal years earlier - 1, % over the whole period, split restated |
| `dividendCut5y` | quality | Dividend cut in 5 years | true when a complete calendar year of the last 5 paid more than 10% less than its base year and the next year did not come back; a stopped dividend is a cut; null without a dividend in the window |
| `end` | tickers.annual | end | column end of fundamentals.annual of the Stocks file |
| `revenue` | tickers.annual | revenue | column revenue of fundamentals.annual of the Stocks file |
| `grossProfit` | tickers.annual | grossProfit | column grossProfit of fundamentals.annual of the Stocks file |
| `operatingIncome` | tickers.annual | operatingIncome | column operatingIncome of fundamentals.annual of the Stocks file |
| `netIncome` | tickers.annual | netIncome | column netIncome of fundamentals.annual of the Stocks file |
| `eps` | tickers.annual | eps | column eps of fundamentals.annual of the Stocks file |
| `operatingCashFlow` | tickers.annual | operatingCashFlow | column operatingCashFlow of fundamentals.annual of the Stocks file |
| `capex` | tickers.annual | capex | column capex of fundamentals.annual of the Stocks file |
| `fcf` | tickers.annual | fcf | column fcf of fundamentals.annual of the Stocks file |
| `assets` | tickers.annual | assets | column assets of fundamentals.annual of the Stocks file |
| `currentLiabilities` | tickers.annual | currentLiabilities | column currentLiabilities of fundamentals.annual of the Stocks file |
| `debt` | tickers.annual | debt | column debt of fundamentals.annual of the Stocks file |
| `equity` | tickers.annual | equity | column equity of fundamentals.annual of the Stocks file |
| `cash` | tickers.annual | cash | column cash of fundamentals.annual of the Stocks file |
| `taxRate` | tickers.annual | taxRate | column taxRate of fundamentals.annual of the Stocks file |
| `end` | tickers.fiscalYears | end | column end of fundamentals.sec.fy of the Stocks file |
| `revenue` | tickers.fiscalYears | revenue | column revenue of fundamentals.sec.fy of the Stocks file |
| `netIncome` | tickers.fiscalYears | netIncome | column netIncome of fundamentals.sec.fy of the Stocks file |
| `operatingIncome` | tickers.fiscalYears | operatingIncome | column operatingIncome of fundamentals.sec.fy of the Stocks file |
| `epsDiluted` | tickers.fiscalYears | epsDiluted | column epsDiluted of fundamentals.sec.fy of the Stocks file |
| `sharesDiluted` | tickers.fiscalYears | sharesDiluted | column sharesDiluted of fundamentals.sec.fy of the Stocks file |
| `buybacks` | tickers.fiscalYears | buybacks | column buybacks of fundamentals.sec.fy of the Stocks file |
| `dividendsPaid` | tickers.fiscalYears | dividendsPaid | column dividendsPaid of fundamentals.sec.fy of the Stocks file |
| `interestExpense` | tickers.fiscalYears | interestExpense | column interestExpense of fundamentals.sec.fy of the Stocks file |
| `end` | tickers.quarters | end | column end of fundamentals.sec.quarters of the Stocks file |
| `start` | tickers.quarters | start | column start of fundamentals.sec.quarters of the Stocks file |
| `revenue` | tickers.quarters | revenue | column revenue of fundamentals.sec.quarters of the Stocks file |
| `netIncome` | tickers.quarters | netIncome | column netIncome of fundamentals.sec.quarters of the Stocks file |
| `operatingIncome` | tickers.quarters | operatingIncome | column operatingIncome of fundamentals.sec.quarters of the Stocks file |
| `cfo` | tickers.quarters | cfo | column cfo of fundamentals.sec.quarters of the Stocks file |
| `capex` | tickers.quarters | capex | column capex of fundamentals.sec.quarters of the Stocks file |
| `epsDiluted` | tickers.quarters | epsDiluted | column epsDiluted of fundamentals.sec.quarters of the Stocks file |
| `sharesDiluted` | tickers.quarters | sharesDiluted | column sharesDiluted of fundamentals.sec.quarters of the Stocks file |
| `debt` | tickers.quarters | debt | column debt of fundamentals.sec.quarters of the Stocks file |
| `cash` | tickers.quarters | cash | column cash of fundamentals.sec.quarters of the Stocks file |
| `shortTermInvestments` | tickers.quarters | shortTermInvestments | column shortTermInvestments of fundamentals.sec.quarters of the Stocks file |
| `minorityInterest` | tickers.quarters | minorityInterest | column minorityInterest of fundamentals.sec.quarters of the Stocks file |
| `preferredStock` | tickers.quarters | preferredStock | column preferredStock of fundamentals.sec.quarters of the Stocks file |
| `ticker` | values | Ticker | ticker as in the Stocks feed |
| `peOwn` | values | P/E on SEC 12 months | last price × diluted weighted shares of the latest known quarter or fiscal year / 12-month net income; null when the newest quarter of the 12 months ended more than 200 days before the last close |
| `pFcfOwn` | values | P/FCF on SEC 12 months | last price × diluted weighted shares of the latest known quarter or fiscal year / 12-month (CFO - capex); null when the newest quarter of the 12 months ended more than 200 days before the last close |
| `evEbit` | values | EV/EBIT | (last price × diluted weighted shares + debt + minority interest + preferred stock - cash - short-term investments) / 12-month operating income; null when the newest quarter of the 12 months ended more than 200 days before the last close |
| `evSales` | values | EV/Sales | (last price × diluted weighted shares + debt + minority interest + preferred stock - cash - short-term investments) / 12-month revenue; null when the newest quarter of the 12 months ended more than 200 days before the last close |
| `pePct10y` | values | P/E percentile in 10 years | share of the monthly P/E values of the last 10 years below today's × 100 |
| `peVsMedian10y` | values | P/E to own 10-year median | today's P/E / median of the monthly P/E values of the last 10 years |
| `peExpensiveShare10y` | values | Months with P/E above 25 in 10 years | share of the monthly P/E values of the last 10 years above 25 × 100 |
| `peTrend10y` | values | P/E trend in 10 years | (exp(least squares slope of ln(monthly P/E) over the years of the last 10 years) - 1) × 100, % a year |
| `pFcfPct10y` | values | P/FCF percentile in 10 years | share of the monthly P/FCF values of the last 10 years below today's × 100 |
| `pFcfVsMedian10y` | values | P/FCF to own 10-year median | today's P/FCF / median of the monthly P/FCF values of the last 10 years |
| `pFcfExpensiveShare10y` | values | Months with P/FCF above 25 in 10 years | share of the monthly P/FCF values of the last 10 years above 25 × 100 |
| `pFcfTrend10y` | values | P/FCF trend in 10 years | (exp(least squares slope of ln(monthly P/FCF) over the years of the last 10 years) - 1) × 100, % a year |
| `capexToCfo5y` | values | CapEx to operating cash flow 5Y | sum of capital expenditures of the last 5 fiscal years / sum of their operating cash flow × 100 |
| `capexToRevenue5y` | values | CapEx intensity 5Y | sum of capital expenditures of the last 5 fiscal years / sum of their revenue × 100 |
| `revenueWorstYear10y` | values | Worst revenue year in 10Y | minimum of the 10 yearly revenue changes of the last 11 fiscal years, % |
| `revenueDownYears10y` | values | Revenue down years in 10Y | count of the last 10 fiscal years whose revenue was below the year before |
| `ebitWorstYear10y` | values | Worst operating income year in 10Y | minimum of the 10 yearly operating income changes of the last 11 fiscal years, %; a year after a loss counts as -100 |
| `opMarginDelta5y` | values | Operating margin change 5Y | operating income / revenue × 100 of the latest fiscal year - the same of the fiscal year 5 years earlier, percentage points |
| `opMarginDelta10y` | values | Operating margin change 10Y | operating income / revenue × 100 of the latest fiscal year - the same of the fiscal year 10 years earlier, percentage points |
| `incrementalEbitMargin5y` | values | Incremental operating margin 5Y | (operating income FY0 - operating income FY-5) / (revenue FY0 - revenue FY-5) × 100 |
| `grossMarginStdev10y` | values | Gross margin spread 10Y | sample standard deviation of gross profit / revenue × 100 over the last 10 fiscal years, percentage points |
| `opMarginStdev10y` | values | Operating margin spread 10Y | sample standard deviation of operating income / revenue × 100 over the last 10 fiscal years, percentage points |
| `roce` | values | ROCE | operating income / (total assets - current liabilities) × 100, latest fiscal year |
| `roicMin10y` | values | Lowest ROIC in 10Y | minimum over the last 10 fiscal years of operating income × (1 - tax rate) / (debt + equity - cash) × 100, each by its year end |
| `revenueGrowth10y` | values | Revenue growth 10Y | ((revenue FY0 / revenue FY-10)^(1/10) - 1) × 100 |
| `franchiseChecks10y` | values | Franchise checks passed (10Y) | count of: roicMin10y >= 12; capexToCfo5y <= 25; grossMarginStdev10y <= 3 (without gross margin: opMarginStdev10y <= 5); sharesChange5y <= 0; no debt or netDebtToEbitda (else lease adjusted) <= 2 |
| `ticker` | levels | Ticker | ticker as in the Stocks feed |
| `cOwnHistoryPe10Y` | levels | P/E by own 10Y rule | integer level of the criterion from the pinned Stocks code, null = no data or not applicable; +2 not above 25; +1 above 25 but falling while EPS grows; 0 always this expensive; -1 expensive, unclear; -3 well above its own 10 years |
| `cOwnHistoryPFcf10Y` | levels | P/FCF by own 10Y rule | integer level of the criterion from the pinned Stocks code, null = no data or not applicable; +2 not above 25; +1 above 25 but falling while FCF per share grows; 0 always this expensive; -1 expensive, unclear; -3 well above its own 10 years |
| `cOwnHistory10Y` | levels | Own 10Y history rule | integer level of the criterion from the pinned Stocks code, null = no data or not applicable; The worse of the P/E and P/FCF verdicts against the own 10 years. 0 or more = allowed by the rule |
| `cRoicStable10Y` | levels | Lowest ROIC of 10Y | integer level of the criterion from the pinned Stocks code, null = no data or not applicable; high: 12, 9, 6, 0 (+2..-1), else -2 |
| `cRoce` | levels | ROCE | integer level of the criterion from the pinned Stocks code, null = no data or not applicable; high: 25, 18, 12, 8, 4, 0 (+3..-2), else -3 |
| `cCapexToCfo5Y` | levels | Capex share of cash flow 5Y | integer level of the criterion from the pinned Stocks code, null = no data or not applicable; low: 10, 20, 35, 50 (+2..-1), else -2 |
| `cCapexToRevenue5Y` | levels | Capex share of revenue 5Y | integer level of the criterion from the pinned Stocks code, null = no data or not applicable; low: 3, 6, 10, 15 (+2..-1), else -2 |
| `cRevenueResilience10Y` | levels | Worst revenue year of 10Y | integer level of the criterion from the pinned Stocks code, null = no data or not applicable; high: 0, -5, -10, -20 (+2..-1), else -2 |
| `cEbitResilience10Y` | levels | Worst operating income year of 10Y | integer level of the criterion from the pinned Stocks code, null = no data or not applicable; high: 0, -10, -20, -35 (+2..-1), else -2 |
| `end` | tickers.yearly10y | end | end of the fiscal year the change is for |
| `revenueChangePct` | tickers.yearly10y | revenueChangePct | revenue of that fiscal year against the year before, % (a year after a zero or negative revenue is -100) |
| `operatingIncomeChangePct` | tickers.yearly10y | operatingIncomeChangePct | operating income of that fiscal year against the year before, % (a year after a loss is -100) |
| `date` | tickers.monthly10y | date | month-end date |
| `close` | tickers.monthly10y | close | closing price of that day |
| `pe` | tickers.monthly10y | pe | P/E of that month end on the SEC 12 months known then, 2 decimals; null where there is no series |
| `pFcf` | tickers.monthly10y | pFcf | P/FCF of that month end on the SEC 12 months known then, 2 decimals; null where there is no series |
| `evEbit` | tickers.monthly10y | evEbit | EV/EBIT of that month end on the SEC 12 months known then, 2 decimals; null where there is no series |
| `evSales` | tickers.monthly10y | evSales | EV/Sales of that month end on the SEC 12 months known then, 2 decimals; null where there is no series |

Data gaps (`gaps` of the coverage row and of the ticker file, in this order; also `meta.gaps` of `api/index.json`):

| Gap | Meaning |
|---|---|
| `noSecLayer` | No SEC data in Stocks |
| `notUsd` | Amounts are not in USD: valuation against own history is not computed |
| `foreignForm` | Annual form 20-F or 40-F: valuation against own history is not computed |
| `noQuarters` | No quarterly data |
| `fiscalYearsBelow10` | Fewer than 10 fiscal years |
| `quartersBelow40` | Fewer than 40 quarters |
| `monthEndsBelow96` | Fewer than 96 month ends in 10 years |

## Levels: what a number means

The part `levels` holds nine criteria a ticker, each one whole number from the pinned code of Stocks (`COMPOUNDER_DEFS`),
judged over the feed metrics of the ticker and its 26 `values`. `null` = no data, or the criterion does not apply to this
business type. The ticker is an input, the level says nothing about it being a compounder. Group sums and rank are not here

| Level | Word | What it means |
|---|---|---|
| +3 | great | best step of a criterion that has one (ROCE 25 or more) |
| +2 | great | best step of the other criteria: inside the best limit, or for an own-history criterion not above 25 |
| +1 | good | second step; for an own-history criterion above 25 but falling while the business grows |
| 0 | so-so | middle step; for an own-history criterion always this expensive, still allowed by the rule |
| -1 | weak | below the middle; for an own-history criterion expensive and unclear |
| -2 | bad | past the last limit of a criterion with five steps or fewer |
| -3 | bad | past the last limit of ROCE; for an own-history criterion well above its own 10 years |

The limits of each criterion (`levels` of `meta.defs`, the fields table above):

| Criterion | Group | Range | Limits |
|---|---|---|---|
| `cOwnHistoryPe10Y` | valuation | -3..3 | +2 not above 25; +1 above 25 but falling while EPS grows; 0 always this expensive; -1 expensive, unclear; -3 well above its own 10 years |
| `cOwnHistoryPFcf10Y` | valuation | -3..3 | +2 not above 25; +1 above 25 but falling while FCF per share grows; 0 always this expensive; -1 expensive, unclear; -3 well above its own 10 years |
| `cOwnHistory10Y` | valuation | -3..3 | The worse of the P/E and P/FCF verdicts against the own 10 years. 0 or more = allowed by the rule |
| `cRoicStable10Y` | quality | -2..2 | high: 12, 9, 6, 0 (+2..-1), else -2 |
| `cRoce` | quality | -3..3 | high: 25, 18, 12, 8, 4, 0 (+3..-2), else -3 |
| `cCapexToCfo5Y` | quality | -2..2 | low: 10, 20, 35, 50 (+2..-1), else -2 |
| `cCapexToRevenue5Y` | quality | -2..2 | low: 3, 6, 10, 15 (+2..-1), else -2 |
| `cRevenueResilience10Y` | moat | -2..2 | high: 0, -5, -10, -20 (+2..-1), else -2 |
| `cEbitResilience10Y` | moat | -2..2 | high: 0, -10, -20, -35 (+2..-1), else -2 |

## Rating: one file for the accounts rating

The part `rating` (`api/rating.json`, one row a ticker, about 0.5 MB) holds the ten numbers the accounts page "Top dividend stocks"
needs and no other part has: they come from the series of the ticker files, so reading them one by one would be 5996 requests.
Every number is computed in the same run from the tables `annual` and `quarters` of the ticker document (code `scripts/rating.ts`),
so a run for some tickers refreshes their rows like every other part, and a row that cannot be computed is `null` (no data).
Quarter numbers need four quarters in a row (eight for the growth); a five-year number needs five fiscal years in a row. The formulas are in
the fields table above (`in` = rating)

## Quality: one file for the accounts quality screener

The part `quality` (`api/quality.json`, one row a ticker) holds what the accounts page "Quality" and its Positions columns need and
no other summary has: years without free cash flow, the worst revenue year, the fall of the gross margin from its best year and the
change of the share count over the last 5 fiscal years, the dividend cuts of the last 5 calendar years, the industry, and the
metrics `fcfPayout` and `operatingMargin` of the Stocks feed as they are. Code `scripts/quality.ts`. A run of years needs fiscal
year ends about a year apart: a hole gives `null` (no data), never zero

## Sources

- The Stocks feed https://daggerok.github.io/Stocks/api/stocks/index.json and the company files beside it
  (`companies/<T>/meta.json` and its history pages), or the same files of the clone `../Stocks` next to this repo when it
  has them (`DATA_INPUTS=auto|local|remote`, default `auto`: the clone first)
- The code of Stocks (`scripts/metrics/history.ts`, `own-history.ts`, `compounder.ts`), pinned by commit in `package.json` (`bun run bump-stocks`
  takes the newest main)
- No token is needed

## How and when it updates

The three commands of "Use it": a few tickers, every ticker, save and send. A run for some tickers keeps the published rows
and ticker files of the others. The same sources give the same bytes, so a run with nothing new writes and commits nothing.
The workflow `.github/workflows/update-data.yml` runs it on workdays (Monday to Friday) at 7:00, 11:00, 15:00 and 19:00
New York time (12:00, 16:00, 20:00 and 00:00 UTC in winter), or by hand from the Actions tab; a late or second
automatic start of the same slot does nothing (`scripts/slot-guard.ts`). Data commits are squashed by the data commit of the shared core (a
row of 10 or more becomes one), so the history stays short

A download that fails is tried three times. When a file the Stocks feed names still cannot be read, the run fails (red in
the Actions tab, the address and the reason are in its log) and the published files stay: an unread company is never
written as an empty row. Eight companies are read at a time (`READ_AT_ONCE` of `scripts/item.ts`)

## Size limits

| Limit | Bytes | At the limit |
|---|---|---|
| One part file or ticker file | 1 048 576 | a part is cut into more files by the hash of the row key (`coverage.0of4.json`), by itself; a larger ticker file fails the run before writing |
| `api/index.json` | 262 144 | the run fails before writing |
| The item, all its files | 201 326 592 (`MAX_BYTES` of `scripts/item.ts`) | warning at 80%; above it the run fails before writing and the published files stay |
| `api/` of the repo | 268 435 456 | `bun run check` fails |

## Who reads it

The Stocks screener (`src/core/screener`) and the accounts viewer (compounder, quality and rating pages). Both read the
published files under https://daggerok.github.io/compounders-scores/api/index.json

## Shared code

The writer, the runner, the check and the data commit are not in this repo: they are the shared core
https://github.com/daggerok/scores-core pinned by commit in `package.json` (`bun run bump-core` takes the newest main).
`scripts/update-data.ts`, `scripts/check.ts` and `scripts/data-commit.ts` only call it with the folder of this repo and are
never edited here. What this repo holds is written in `scripts/item.ts` and `scripts/fields.ts` and tested in
`scripts/item.test.ts`

## Checks

`bun install --frozen-lockfile`, `bun test`, `bun run check`, `git diff --check`
