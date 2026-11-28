# Telegram Browser Desk Product Scope

- Path: `ctx/docs/product/overview.md`
- Changed: `20261126`

The accepted target is an independently installable PDE v3 Browser Desk for a Person's Telegram account. It starts and remains administrable without Telegram configuration, Telegram authorization, Office attachment or Gate connectivity. Telegram setup and authentication are independent of Office attachment, Gate Trust and Consumer enrollment.

The Resource offers seven read Operations: `get_me`, `get_peer`, `find_peers`, `list_dialogs`, `list_messages`, `get_messages` and `search_messages`; and four state-changing text Operations: `send_text`, `edit_message`, `forward_messages` and `mark_read`. Account-wide discovery and access to peers available to the connected account must be clear to the Person. Authorization is by Operation Code; there is no chat, contact or message-level Consumer filtering. Default Exposition remains only `get_me`; every other Operation requires deliberate Core Operation Policy configuration. Telegram's own restrictions still apply. Results are text projections that flag non-text content without returning it. Search coverage is provider-dependent and not exhaustive; reads do not mark messages as read. Forwarding accepts only source messages inspected as text-only before one provider invocation.

Effects return confirmed success only when the provider acknowledges the requested peer, message and content where available. `mark_read` confirms completion of the awaited provider method. A partial forward, lost acknowledgment, detach during dispatch or unverifiable response has an unknown outcome and is never automatically retried by the Resource. Clients may perform internal retries; their behavior and safeguards are documented in the [implementation report](../../assets/reports/issue-14-telegram-text-effects.md). Real Telegram activity remains outside deterministic checks.

The browser owns local account configuration and session material; trusted scripts in its effective storage context can access them. Login codes and passwords are transient setup inputs. Installing a Browser Desk does not guarantee uninterrupted background execution. Explicit close, automatic reconnection intent, Telegram logout, clearing Resource data, resetting PDE installation and Desk detachment are distinct actions. Settings lets an eligible standalone presentation reset PDE data while preserving Telegram application settings and mtcute session; this creates a new Desk identity and requires Office relationships, Gate trust, Consumer Access and Policies to be established again.

History returns text content without reaction facts. No reaction operation is promised. Real Telegram authorization and message sending need separate human permission; controlled tests do not establish live acceptance.

See [Resource integration](../architecture/migration/v3-baseline.md) and the [canonical Desk contract](https://github.com/flancer32/pde-skill/blob/main/skills/pde-skill/references/components/desk.md).
