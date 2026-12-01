---
title: Development Workflow
description: Commands, conventions, and build/deploy caveats for day-to-day FLUX India development.
tags: [team, workflow]
---

# Development Workflow

Commands and conventions for day-to-day work on FLUX India.

## Commands

Scripts are defined in [package.json](../package.json):

| Command | What it does |
| :--- | :--- |
| `npm run dev` | Starts `next dev` ([README.md](../README.md)) |
| `npm run build` | Runs `next build`, then copies `.htaccess` files and creates `out/uploads/bom` ([package.json](../package.json)) |
| `npm start` | Runs `next start` |
| `npm run lint` | Runs ESLint |

## Build and deployment handoff

`npm run build` produces a static export in `out/`, including the `/api/` and `/admin/` directories ([DEPLOYMENT.md#step-1-build-the-static-frontend](../DEPLOYMENT.md#step-1-build-the-static-frontend)). Database and admin-account setup on InfinityFree is covered in [DEPLOYMENT.md](../DEPLOYMENT.md) and [database/README.md](../database/README.md).

> [!WARNING]
> Do not hand-edit the `<!-- BEGIN:nextjs-agent-rules -->` block in [AGENTS.md](../AGENTS.md): `next dev` regenerates it. Consult the bundled Next.js docs under `node_modules/next/dist/docs/` when an API looks unfamiliar ([AGENTS.md](../AGENTS.md)).

## Conventions

- Keep API responses in the standard success/error envelope defined in [API.md#response-envelope-standard](../API.md#response-envelope-standard).
- Treat [API.md](../API.md) and [database/README.md](../database/README.md) as the source of truth for endpoint and schema changes; update them alongside code.

## Open items

TODO: branch naming, commit style, review/approval expectations, and test strategy are not documented in the existing docs. Confirm them with the team before relying on a convention here.
