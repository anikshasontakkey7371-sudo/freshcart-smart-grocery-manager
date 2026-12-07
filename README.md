# FreshCart — Smart Grocery List & Inventory Manager

A full-stack, offline-capable PWA for managing household, hostel, or café pantry inventory, expiry dates, smart grocery lists, recipes, barcode scanning, receipt OCR, and INR price history.

## Architecture

- `/apps/web`: Next.js 15 + React 19 + TypeScript + Tailwind CSS + PWA + IndexedDB
- `/apps/api`: NestJS + Prisma ORM + PostgreSQL + BullMQ + Redis + JWT
- `/apps/ingest`: Python FastAPI + Receipt OCR (Tesseract/fallback) + Barcode Lookup
- `/infra`: Docker Compose for PostgreSQL, Redis, FastAPI, NestJS, and Next.js

## Quick Start (Docker Compose)

1. Copy `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```
2. Start all services:
   ```bash
   docker compose -f infra/docker-compose.yml up -d --build
   ```
3. Seed demo data:
   ```bash
   docker compose -f infra/docker-compose.yml exec api npx prisma db seed
   ```
4. Open `http://localhost:3000` and click **Quick Demo Sign In** (`demo@smartgrocery.app` / `Password123!`).

## Local Development

```bash
# Install JS dependencies
npm install

# Generate Prisma client, run migrations, and seed
npm run prisma:generate
npm run prisma:migrate
npm run prisma:seed

# Start API and Web
npm run dev:api
npm run dev:web
```

## Tests & Production Builds

```bash
# API Unit Tests
npm run test:api

# Production Builds
npm run build:api
npm run build:web

# FastAPI Tests
cd apps/ingest && pytest

# Playwright E2E Tests (with web & api running)
npm run test:web
```
