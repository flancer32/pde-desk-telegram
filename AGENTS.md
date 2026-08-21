# Telegram Desk Repository

## Purpose

This repository contains `@flancer32/pde-desk-telegram`, a TeqFW Telegram Desk for Personal Digital Embassy.
A Desk represents a class of Owner resources and exposes related capabilities; it is not an AI assistant, an authorization service, or an MCP tool.

## Reading and Editing

- Read `README.md` for the package boundary, security model, current implementation, and verification commands.
- Read `skills/pde-desk-telegram/` only when working on package integration, maintenance, or the published package skill.
- Verify exact DI tokens, operation shapes, configuration, and test behavior in `package.json`, `types.d.ts`, source, and tests before changing them.

## PDE Boundary

The consuming PDE Runtime owns Owner authentication, external Actor/Client authentication, OAuth flows, grants, revocation, and central authorization.
This Desk must not introduce a competing PDE authorization model or client-facing bypass.
The current package can be invoked directly for local setup and tests; that fact does not mean central PDE authorization is implemented or bypass-safe in a deployed Runtime integration.

Keep Telegram and Owner credentials, login codes, session data, and secret configuration outside operation contracts, logs, prompts, fixtures, and source control.
