# compounders-scores

What the Stocks feed holds, for each of its tickers, to compute the compounder measures from, as plain JSON files published
by GitHub Pages straight from this repo:
https://daggerok.github.io/compounders-scores/api/index.json

This repo holds one heavy data item and nothing else: its data under `api/`, the Bun script that rebuilds it and its checks.
This README is its only markdown file and its whole documentation (`bun run check` fails otherwise)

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
- https://daggerok.github.io/compounders-scores/api/tickers/MA.json - the series of one ticker

## What the data is

For each ticker of the Stocks feed: what Stocks holds to compute the compounder measures from (its SEC fiscal years and
quarters, its annual rows, its month-end closes of the last 10 years), one row a ticker, plus a file a ticker with those
series. The tickers are inputs: nothing here calls a ticker a compounder, no ticker has to pass anything. The measures
themselves (values and monthly series, then criteria levels) come in later steps

## Shape and fields

`api/index.json` -> the part `coverage` (`api/coverage.json`, one row a ticker, sorted by `ticker`, one row a line; its field
`file` names the ticker file) -> `api/tickers/<T>.json`. A ticker file holds `source` (the Stocks file, its currency, annual
form and taxonomy), `gaps` and four tables `annual`, `fiscalYears`, `quarters`, `monthly10y`, each as `fields` and `rows`
(newest first as in Stocks; `monthly10y` oldest first, only closed months). It holds no run time, price or price date: a ticker
file changes only when the filings change or a month closes. The same table is `meta.fields` of `api/index.json` and the
source of the hints of the apps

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
| `sharesDiluted` | tickers.fiscalYears | sharesDiluted | column sharesDiluted of fundamentals.sec.fy of the Stocks file |
| `end` | tickers.quarters | end | column end of fundamentals.sec.quarters of the Stocks file |
| `start` | tickers.quarters | start | column start of fundamentals.sec.quarters of the Stocks file |
| `revenue` | tickers.quarters | revenue | column revenue of fundamentals.sec.quarters of the Stocks file |
| `netIncome` | tickers.quarters | netIncome | column netIncome of fundamentals.sec.quarters of the Stocks file |
| `operatingIncome` | tickers.quarters | operatingIncome | column operatingIncome of fundamentals.sec.quarters of the Stocks file |
| `cfo` | tickers.quarters | cfo | column cfo of fundamentals.sec.quarters of the Stocks file |
| `capex` | tickers.quarters | capex | column capex of fundamentals.sec.quarters of the Stocks file |
| `sharesDiluted` | tickers.quarters | sharesDiluted | column sharesDiluted of fundamentals.sec.quarters of the Stocks file |
| `debt` | tickers.quarters | debt | column debt of fundamentals.sec.quarters of the Stocks file |
| `cash` | tickers.quarters | cash | column cash of fundamentals.sec.quarters of the Stocks file |
| `shortTermInvestments` | tickers.quarters | shortTermInvestments | column shortTermInvestments of fundamentals.sec.quarters of the Stocks file |
| `minorityInterest` | tickers.quarters | minorityInterest | column minorityInterest of fundamentals.sec.quarters of the Stocks file |
| `preferredStock` | tickers.quarters | preferredStock | column preferredStock of fundamentals.sec.quarters of the Stocks file |
| `date` | tickers.monthly10y | date | month-end date |
| `close` | tickers.monthly10y | close | closing price of that day |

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

## Sources

- The Stocks feed https://daggerok.github.io/Stocks/api/stocks/index.json and the company files beside it
  (`companies/<T>/meta.json` and its history pages), or the same files of the clone `../Stocks` next to this repo when it
  has them (`DATA_INPUTS=auto|local|remote`, default `auto`: the clone first)
- The code of Stocks (`scripts/metrics/history.ts`, `monthEnds`), pinned by commit in `package.json` (`bun run bump-stocks`
  takes the newest main)
- No token is needed

## How and when it updates

The three commands of "Use it": a few tickers, every ticker, save and send. A run for some tickers keeps the published rows
and ticker files of the others. The same sources give the same bytes, so a run with nothing new writes and commits nothing.
There is no schedule yet: the runs are started by hand. Data commits are squashed by the data commit of the shared core (a
row of 10 or more becomes one), so the history stays short

## Size limits

| Limit | Bytes | At the limit |
|---|---|---|
| One part file or ticker file | 1 048 576 | a part is cut into more files by the hash of the row key (`coverage.0of4.json`), by itself; a larger ticker file fails the run before writing |
| `api/index.json` | 262 144 | the run fails before writing |
| The item, all its files | 201 326 592 (`MAX_BYTES` of `scripts/item.ts`) | warning at 80%; above it the run fails before writing and the published files stay |
| `api/` of the repo | 268 435 456 | `bun run check` fails |

## Who reads it

Nobody yet. The screener of Stocks and accounts come in the next steps; they will read it with the loader of the shared core
(`data-repo-core/loader`), from the local clone `investments/compounders-scores` first, else from
https://daggerok.github.io/compounders-scores/api/index.json

## Shared code

The writer, the runner, the check and the data commit are not in this repo: they are the shared core
https://github.com/daggerok/data-repo-core pinned by commit in `package.json` (`bun run bump-core` takes the newest main).
`scripts/update-data.ts`, `scripts/check.ts` and `scripts/data-commit.ts` only call it with the folder of this repo and are
never edited here. What this repo holds is written in `scripts/item.ts` and `scripts/fields.ts` and tested in
`scripts/item.test.ts`

## Checks

`bun install --frozen-lockfile`, `bun test`, `bun run check`, `git diff --check`
