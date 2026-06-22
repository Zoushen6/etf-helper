# Interaction Design

This document records the first clickable H5 prototype flow for ETF Helper.

## Core Flow

The app starts from the watchlist overview. The overview should answer one question first: which tracked funds need attention now?

Primary interactions:

- Tap a high-premium Nasdaq ETF card or row to open the Nasdaq ETF premium detail screen.
- Tap the add/search entry to open the fund search and mapping screen.
- Tap the data source entry to open the data source and display-rule screen.
- Tap back from secondary screens to return to the watchlist overview.

## Screen Roles

### Watchlist Overview

The overview combines three layers:

- summary metrics for the whole watchlist
- high-priority Nasdaq ETF premium risk
- overseas thematic fund estimate movement

The Nasdaq ETF premium section is intentionally above the overseas thematic fund list because premium risk is more actionable during China market hours.

### Fund Search And Mapping

The search screen resolves name-based funds into stable fund codes.

Rules:

- Fund code is the persistent identifier.
- Fund name is display text.
- A/C share classes and similarly named products must be disambiguated before saving.
- Estimated daily change and NAV change remain separate display fields.

### Nasdaq ETF Premium Detail

The premium detail screen focuses on exchange-traded ETF risk.

It must show:

- market price
- IOPV or estimated fair value
- premium rate
- quote time
- IOPV or estimate time
- source and freshness

### Data Source And Rules

The data source screen explains why different instruments have different freshness:

- Exchange-traded ETFs can show market price and premium rate.
- Global thematic funds usually show estimated NAV and official NAV.
- Estimated NAV must not be labeled as official NAV.
- Premium rate must not be shown without its denominator source.

## Prototype Navigation

The first Figma prototype should support these clicks:

- Overview high-premium Nasdaq ETF section -> Nasdaq ETF Premium Detail
- Overview overseas thematic fund section -> Fund Search And Mapping
- Overview data source nav item -> Data Source And Rules
- Search screen back -> Overview
- Premium detail back -> Overview
- Premium detail data source tab -> Data Source And Rules
- Data source screen back -> Overview

## Open Decisions

- Whether fund group tabs should switch in-page content or navigate to separate screens.
- Whether the search screen should include a confirmation bottom sheet for ambiguous fund names.
- Whether premium thresholds should be editable from settings or remain fixed defaults in the first version.
