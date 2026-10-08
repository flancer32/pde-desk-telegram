# Telegram Desk Repository

## Purpose

This repository contains `@flancer32/pde-desk-telegram`, a TeqFW Telegram Desk for Personal Digital Embassy.
A Desk represents a category of Owner Resources and exposes related Capabilities; it is not an AI assistant, authorization server, or MCP tool.

## Reading and Editing

- Read `README.md` for package boundary, security model, current implementation, and verification commands.
- Read `skills/pde-desk-telegram/` only for package integration, maintenance, or published skill work.
- Verify exact DI tokens, operation shapes, configuration, and test behavior in `package.json`, `types.d.ts`, source, and tests before changing them.

## PDE Boundary

The consuming PDE Runtime owns Owner authentication and Owner Sessions, trusted Client identity, OAuth authorization/token handling, Delegation/revocation, audit, and central protected-resource authorization.
This Desk must not introduce a competing access model or Client-facing bypass.
Direct local invocation is valid for trusted setup and tests only; it does not prove Runtime authorization exists or is bypass-safe in deployment.

Keep Telegram and Owner credentials, login codes, session data, and secret configuration outside operation contracts, logs, prompts, fixtures, and source control.

## Verification Scope

Read [package verification](ctx/docs/code/testing.md) before selecting checks. PDE is in active evolution: finish this package against its local targets, then check only affected consumer boundaries and basic composition smoke. Do not recursively test dependencies or run every available suite for every edit.
