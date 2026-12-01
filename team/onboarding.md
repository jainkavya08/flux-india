---
title: New Team Member Onboarding
description: Checklist to get a new FLUX India contributor from a fresh clone to a working local setup.
tags: [team, onboarding]
---

# New Team Member Onboarding

This checklist gets a new contributor from a fresh clone to a working local setup. It points at the project docs rather than duplicating them.

## 1. Get the code and run it locally

FLUX India is a Next.js project bootstrapped with `create-next-app` ([README.md](../README.md)). Start the dev server with `npm run dev` (or the yarn/pnpm/bun equivalents), then open `http://localhost:3000` ([README.md#getting-started](../README.md#getting-started)).

> [!IMPORTANT]
> This Next.js version has breaking changes; read the bundled guides in `node_modules/next/dist/docs/` before writing code ([AGENTS.md](../AGENTS.md)). The agent-rules block in that file is re-added by `next dev`, so leave it in place.

## 2. Read the core docs

| Doc | What it gives you |
| :--- | :--- |
| [README.md](../README.md) | Local dev entry point and project origin |
| [API.md](../API.md) | Endpoint contracts, response envelope, public and admin endpoints |
| [database/README.md](../database/README.md) | MySQL tables, indexes, and setup steps |
| [DEPLOYMENT.md](../DEPLOYMENT.md) | InfinityFree deployment walkthrough |
| [Development workflow](./development-workflow.md) | Commands, conventions, and handoff |
| [Architecture overview](./architecture-overview.md) | How the pieces fit together |

## 3. Understand the product flow

The backend exposes BOM and procurement endpoints under `/api/` with a consistent UTF-8 JSON envelope ([API.md#response-envelope-standard](../API.md#response-envelope-standard)). Submissions are stored in `bom_submissions` and admin accounts in `admin_users` ([database/README.md#1-tables-overview](../database/README.md#1-tables-overview)).

## 4. Before your first change

- Run `npm run lint`, the project ESLint script ([package.json](../package.json)).
- Check the [development workflow](./development-workflow.md) for build and deployment caveats.
- TODO: add team-specific steps (repository access, code-review owner, environment variables) once confirmed.
