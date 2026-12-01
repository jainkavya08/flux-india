---
title: Team FAQ
description: Recurring FLUX India how-to questions answered from the existing project documentation.
tags: [team, faq]
---

# Team FAQ

Answers to recurring questions, sourced from the project documentation.

## How do I run the site locally?

Run `npm run dev` and open `http://localhost:3000` ([README.md#getting-started](../README.md#getting-started)).

## Which Next.js version is in use, and why check the bundled docs?

[package.json](../package.json) pins Next.js 16.3.4 and React 19.2.8. [AGENTS.md](../AGENTS.md) warns that this version has breaking changes and directs contributors to `node_modules/next/dist/docs/`.

## What does a successful API response look like?

Success responses use `{ success: true, message, data }`; errors use `{ success: false, message, field? }` ([API.md#response-envelope-standard](../API.md#response-envelope-standard)).

## How are BOM submissions stored?

In the `bom_submissions` table, with statuses `New`, `Reviewed`, `Quoted`, and `Closed` ([database/README.md#1-tables-overview](../database/README.md#1-tables-overview)).

## Where are deployment credentials documented?

In the InfinityFree control-panel section of [DEPLOYMENT.md#1-information-required-from-infinityfree](../DEPLOYMENT.md#1-information-required-from-infinityfree).

## How do I create the first admin account?

Run `php database/create-admin.php admin "YourSecureAdminPassword123"` locally, then execute the generated SQL in phpMyAdmin ([DEPLOYMENT.md](../DEPLOYMENT.md), [database/README.md](../database/README.md)).

## Still unresolved

TODO: add answers for team-specific items (access requests, review ownership, staging environment) once confirmed.
