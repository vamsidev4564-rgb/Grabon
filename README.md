# SmartDeals

SmartDeals is an India-focused website for discovering useful coupons and deals from legitimate merchants. The product and technical decisions are documented in [`docs/`](docs/).

This repository uses npm workspaces to keep the Next.js website and Express API in one repository while keeping them as separate applications.

## Prerequisites

- Node.js 24 or newer
- npm

## Local setup

1. Install the dependencies from the repository root with `npm install`.
2. Create local environment files from `apps/web/.env.example` and `apps/api/.env.example`.
3. Start the API with `npm run dev:api`.
4. Start the website in another terminal with `npm run dev:web`.

The API scaffold currently exposes `GET http://localhost:5000/api/v1/health`. MongoDB Atlas connection and product APIs will be added in later steps.

Do not commit local `.env` files or credentials. The `.env.example` files contain configuration names and safe local defaults only.
