# Static-first H5 app with replaceable data adapters

ETF Helper will start as a GitHub Pages hosted Web/H5 app and fetch quote data through replaceable provider adapters instead of committing to a backend first. This keeps personal use cheap and simple while leaving room for a later serverless relay if public quote APIs hit CORS, header, freshness, or rate-limit problems.

## Considered Options

- Pure frontend fetching from public providers
- Frontend plus serverless relay
- Full backend with database and scheduled ingestion

## Consequences

Every quote displayed by the app must carry source, timestamp, and freshness metadata. Nasdaq ETF premium tracking must distinguish official IOPV from estimated fair value so the UI does not overstate real-time accuracy.
