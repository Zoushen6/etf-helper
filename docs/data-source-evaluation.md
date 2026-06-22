# Data Source Evaluation

This document evaluates upstream data choices before implementation. ETF Helper is a personal Web/H5 tool, so the preferred design is static-first with replaceable data adapters.

## Recommended Shape

Use a provider adapter layer instead of binding screens directly to any single upstream API.

The app should normalize all upstream responses into a small internal model:

- `instrumentId`: fund or index code
- `instrumentType`: `exchange-traded-etf`, `off-exchange-fund`, or `index`
- `name`
- `marketPrice`
- `dailyChangeRate`
- `nav`
- `estimatedNav`
- `iopv`
- `premiumRate`
- `quoteTime`
- `source`
- `freshness`: `real-time`, `delayed`, `estimated`, `end-of-day`, or `stale`

For display, every numeric quote should carry its timestamp and freshness label. For Nasdaq ETFs, freshness is part of the data, not a UI detail.

## Data Categories

### Exchange-Traded ETF Quotes

Required fields:

- latest market price
- daily change rate
- volume or amount
- quote time

Candidate upstreams:

- Eastmoney quote endpoints
- Sina quote endpoints
- Tencent quote endpoints
- official exchange pages from SSE/SZSE as reference sources, not necessarily as the first H5 runtime source

Recommended approach:

Use Eastmoney or Sina as the first runtime quote provider, with a second provider as fallback. Official exchange websites are important for definitions and product lists, but are less convenient as a high-frequency personal H5 runtime source.

Expected real-time level:

Good enough for a personal watchlist if refreshed every 5-15 seconds during trading hours. Treat it as delayed or provider-dependent market data, not guaranteed tick-by-tick trading data.

### Off-Exchange Fund Data

Required fields:

- fund name
- fund code
- latest official NAV
- NAV date
- estimated NAV when available
- estimated daily change rate
- estimate update time

Candidate upstreams:

- Tiantian Fund / Eastmoney fund pages and JSONP-style endpoints
- fund company pages for official NAV confirmation

Recommended approach:

Use Tiantian Fund / Eastmoney as the first provider for personal use, but label estimated NAV clearly. Official NAV should be treated as end-of-day data.

Expected real-time level:

Estimated NAV may update intraday, but it is not official. Official NAV is generally end-of-day and should not be mixed with intraday price movement.

### Global Thematic Fund Watchlist

The user also wants to track overseas-themed funds by estimated daily movement and NAV movement. These should be modeled as `off-exchange-fund` or `global-thematic-fund` entries unless a specific exchange-traded code is confirmed.

Initial name-based watchlist:

- 华宝纳斯达克精选
- 浦银安盛全球智能科技
- 广发全球精选
- 嘉实全球产业升级
- 嘉实美国成长
- 易方达标普信息科技
- 易方达全球成长精选
- 国富全球科技
- 建信新兴市场混合
- 汇添富全球移动互联
- 华夏全球科技先锋
- 华夏移动互联
- 银华海外数字经济
- 长城全球新能源车
- 华宝海外新能源汽车
- 华宝海外科技
- 华宝致远混合
- 景顺长城纳斯达克科技
- 天弘全球高端制造
- 富国全球科技互联网
- 国富亚洲机会

Required fields for this group:

- fund code, once resolved from the fund name
- fund name
- latest official NAV
- NAV date
- estimated NAV, when available
- estimated daily change rate, when available
- estimate update time
- benchmark or theme label, when available
- source and freshness

Recommended approach:

Resolve fund names to codes through Tiantian Fund / Eastmoney search data before runtime tracking. Store the resolved code in the user's watchlist, because names can have A/C/share-class variants and provider display names may differ.

Display rule:

These funds should show "估算涨跌幅" and "净值涨跌幅" as separate fields when both exist. Do not display a premium rate unless the fund is confirmed to be an exchange-traded ETF with market price and IOPV data.

Expected real-time level:

This group is usually less real-time than exchange-traded ETFs. Intraday values are provider estimates, while official NAV is generally published after market close or later for overseas/QDII funds because overseas market close, currency conversion, and fund accounting introduce extra delay.

### Index Data

Required fields:

- index latest value
- daily change rate
- quote time

Candidate upstreams:

- Eastmoney or Sina global index data
- China Securities Index / exchange-linked pages for domestic index reference
- Nasdaq-related provider data for Nasdaq 100 reference

Recommended approach:

Use index data mainly as context. Do not derive Nasdaq ETF premium directly from index change alone unless the app explicitly marks it as an estimate.

Expected real-time level:

Domestic index data can be refreshed intraday. Nasdaq 100 data during China daytime is often based on previous close or futures-related estimates, so it must be marked by source and timestamp.

## Nasdaq ETF Premium Tracking

The app should treat Nasdaq ETFs as a special watchlist category.

Examples include:

- `513100` Nasdaq ETF
- `159941` Nasdaq ETF
- `513300` Nasdaq ETF
- `513870` Nasdaq ETF
- `159696` Nasdaq ETF
- `159509` Nasdaq-related technology ETF

Required fields:

- market price
- daily change rate
- IOPV or estimated fair value
- premium rate
- quote time
- IOPV or estimate time
- risk flag

Premium rate formula:

```text
premiumRate = marketPrice / iopv - 1
```

If the app uses estimated fair value instead of official IOPV, the field should not be labeled as IOPV. Use `estimatedNav` or `estimatedFairValue` and show the source.

Recommended risk flags:

- normal: absolute premium rate below 2%
- attention: premium rate at or above 2%
- high: premium rate at or above 5%
- extreme: premium rate at or above 10%

These thresholds are product defaults, not investment advice. They should be configurable.

## Runtime Architecture

Phase 1 should stay frontend-only:

- GitHub Pages hosts the H5 app.
- Browser storage keeps watchlist funds and groups.
- Data adapters fetch public quote data directly when CORS allows it.
- TanStack Query controls refresh, cache, retry, and stale status.

Phase 2 adds a lightweight data relay only if needed:

- A serverless function or small proxy handles CORS, provider headers, and rate limiting.
- The proxy must not store user watchlists.
- The proxy can normalize provider responses but should keep source timestamps.

Phase 3 adds scheduled snapshots only if the user wants history:

- GitHub Actions can generate daily static JSON snapshots after market close.
- The H5 app can read those JSON files for historical charts.

## Design Rules

- Never show a premium rate without the denominator source.
- Never label estimated NAV as official NAV.
- Never mix exchange-traded ETF market price and off-exchange fund NAV in one unnamed "涨跌幅" column.
- Always show quote time for Nasdaq ETFs and high-premium ETFs.
- Prefer a degraded but transparent value over a hidden stale value.
