# Workspace

## Overview

pnpm workspace monorepo using TypeScript. This is a Couple Wealth Builder app — a smart AI finance advisor and wealth building mobile app for Khushi and Mukund.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)
- **Mobile**: Expo (React Native) with Expo Router

## Structure

```text
artifacts-monorepo/
├── artifacts/
│   ├── api-server/         # Express API server
│   └── mobile/             # Expo React Native mobile app
├── lib/                    # Shared libraries
│   ├── api-spec/           # OpenAPI spec + Orval codegen config
│   ├── api-client-react/   # Generated React Query hooks
│   ├── api-zod/            # Generated Zod schemas from OpenAPI
│   └── db/                 # Drizzle ORM schema + DB connection
├── scripts/                # Utility scripts
├── pnpm-workspace.yaml
├── tsconfig.base.json
├── tsconfig.json
└── package.json
```

## App Details — Couple Wealth Builder

**Users**: Khushi & Mukund (Siolim, Goa)

**Initial Savings**:
- Khushi: ₹38,000
- Mukund: ₹5,000

**Financial Goal**: ₹30,00,000 in 3 years

**Budget Framework**:
- Essentials: 55% (~₹20.7K/month)
- Lifestyle: 25% (~₹9.4K/month)
- Investment: 10% (~₹3.7K/month)
- Buffer: 10%

**App Features**:
1. Dashboard — Net worth, daily safe spend, wealth level progress, stats
2. Add Transaction — Full category/user/type form with payment modes
3. Insights — AI budget intelligence, Khushi vs Mukund chart, category analysis
4. Reports — Monthly reports, investment tracking, CSV export

**Wealth Levels**:
- L1: Beginner (<₹50K)
- L2: Starter (>₹50K)
- L3: Saver (>₹1L)
- L4: Investor (>₹3L)
- L5: Wealth Builder (>₹10L)

## Database Schema

- `transactions` — All financial transactions (income/expense/saving)
- `investments` — SIP, Gold, Emergency Fund, etc.

## API Endpoints

- `GET /api/summary` — Financial summary with net worth
- `GET/POST /api/transactions` — List/create transactions
- `DELETE /api/transactions/:id` — Delete transaction
- `GET/POST /api/investments` — List/create investments
- `PUT/DELETE /api/investments/:id` — Update/delete investment

## TypeScript & Composite Projects

- `lib/*` packages are composite and emit declarations via `tsc --build`
- `artifacts/*` are leaf workspace packages
- Root `tsconfig.json` is a solution file for libs only

## Root Scripts

- `pnpm run build` — runs `typecheck` first, then recursively runs `build`
- `pnpm run typecheck` — runs `tsc --build --emitDeclarationOnly`
