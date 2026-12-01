---
title: Architecture Overview
description: Map of the FLUX India stack, request flow, and deployment shape sourced from the repo manifest and project docs.
tags: [team, architecture]
---

# Architecture Overview

A map of the FLUX India stack based on the repository manifest and existing project docs.

## Stack at a glance

| Layer | Technology | Source |
| :--- | :--- | :--- |
| Frontend | Next.js 16.3.4, React 19.2.8 | [package.json](../package.json) |
| Styling | Tailwind CSS 4, `clsx`, `tailwind-merge` | [package.json](../package.json) |
| Language and tooling | TypeScript 5, ESLint 9 | [package.json](../package.json) |
| Forms | `react-hook-form`, `zod`, `@hookform/resolvers` | [package.json](../package.json) |
| Backend | PHP endpoints under `/api/`, MySQL | [API.md](../API.md), [database/README.md](../database/README.md) |
| Hosting | Static export to `out/` on InfinityFree | [DEPLOYMENT.md](../DEPLOYMENT.md) |

## Request and data flow

```mermaid
flowchart LR
  A[Customer site] --> B[PHP API under /api/]
  B --> C[(MySQL bom_submissions)]
  D[Admin UI] --> B
  B --> D
```

The public BOM submission endpoint accepts contact details, requirements, and an optional uploaded file ([API.md#public-endpoints](../API.md#public-endpoints)). Submissions land in `bom_submissions`; admin accounts use bcrypt hashes in `admin_users` ([database/README.md#1-tables-overview](../database/README.md#1-tables-overview)). Admin endpoints require a PHP session (`PHPSESSID`) and return `401` when unauthenticated ([API.md#admin-endpoints-session-authenticated](../API.md#admin-endpoints-session-authenticated)).

## Deployment shape

The build is a static Next.js export: `npm run build` writes HTML, CSS, JS, and the `/api/` and `/admin/` directories into `out/` ([DEPLOYMENT.md#step-1-build-the-static-frontend](../DEPLOYMENT.md#step-1-build-the-static-frontend)). Credentials and FTP details come from the InfinityFree control panel ([DEPLOYMENT.md#1-information-required-from-infinityfree](../DEPLOYMENT.md#1-information-required-from-infinityfree)).

> [!NOTE]
> This page is a map, not a copy of the authoritative docs. For endpoint fields and schema columns, use [API.md](../API.md) and [database/README.md](../database/README.md).
