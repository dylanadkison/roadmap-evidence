# Roadmap Evidence

## What Roadmap Evidence does

Roadmap Evidence turns scattered customer feedback into ranked customer-problem clusters with deterministic evidence: mention volume, affected accounts, associated ARR, recency, and source mix. Each problem includes original customer quotes and a Jira-ready problem statement.

## Running locally

```bash
npm install
npm run dev
```

Open `http://localhost:3000`. Use the bundled sample CSV or upload your own.

## Environment variables

Copy `.env.example` to `.env.local` and add:

```bash
OPENAI_API_KEY=
```

When no key is present, the app uses a clearly labeled development demo mode. A configured key is always used and is never exposed to the browser.

## CSV format

The `feedback` column is required. Optional columns are `feedback_id`, `date`, `account`, `arr`, and `source`. Quoted fields and commas inside feedback are supported. Invalid optional ARR/date values are ignored.

## Current V0 limitations

- CSV uploads only
- no persistent database
- no authentication
- no Jira integration
- optimized for small test datasets
- AI clustering quality will need further evaluation before production use
