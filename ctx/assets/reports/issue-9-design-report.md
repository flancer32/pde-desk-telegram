# Issue 9 Design Review Report

Date: 2026-11-16. Issue: https://github.com/flancer32/pde-desk-telegram/issues/9. Resolver: `flancer32/pde-desk-telegram`.

The [proposal](../../agent/proposals/telegram-agent-api.md) and [plan](../../agent/proposals/telegram-agent-plan.md) are redesigned for Person review; the architecture documents point to those artifacts. Issue #9 supersedes the earlier migration, legacy `get_me` schema preservation, Telegram-local scopes and Settings, action modes and delayed confirmation decisions. The proposed implementation explicitly replaces the old MVP API. Current code, accepted context, Core grants and deployment are unchanged by this documentation work.

The proposed catalog is `get_me`, `get_peer`, `find_peers`, `list_dialogs`, `list_messages`, `get_messages`, `search_messages`, `send_text`, `edit_message`, `forward_messages` and `mark_read`. The shapes carry text and a simple non-text indicator; forwarding requires inspected text-only sources. The existing Desk Core Operation Policy remains the grant boundary, with Telegram account permissions. Effects require one Resource dispatch and honest acknowledgment or uncertainty.

The first proposed Luna slice is an isolated teleproto browser and retry feasibility fixture; mtcute remains primary and work can continue if the proof fails. Genuine implementation questions are teleproto browser/session support and effect retries, mtcute's effect retry behavior, resolvability of typed peer IDs and public usernames, and actual search coverage and acknowledgment mapping. Current mtcute declarations were inspected for the listed provider methods; declarations do not prove those runtime properties. Person review precedes implementation; no Luna agent, real Telegram account or deployment was used.

Focused document checks cover catalog code syntax and uniqueness, mandatory contracts, pointers and local links, and whitespace. This is design evidence, not live acceptance or a browser feasibility result.
