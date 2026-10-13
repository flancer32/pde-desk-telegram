# Product Overview

- Path: `ctx/docs/product/overview.md`
- Changed: `20261013`

Telegram Desk is a first-party browser-local Resource Adapter in PDE v2. It enables bounded Telegram
work for the represented Person through a Personal Runtime and connected Hubs/Invokers.
Read [current scope](next-iteration.md) before [migration plan](../architecture/migration/overview.md).

Implemented Operations provide identity, contact search, bounded chat/history reads and text sending. Local authorization
asks for phone, code and optional 2FA password, or restores the same-origin browser session. These inputs
never become delegated Operations. Account-wide contact/chat discovery requires independent deliberate grants; discovery never authorizes follow-up reads or sends.
Historical product documents describe only the preserved `v0.x` implementation.

An authorized browser connection remains desired until explicit Close connection or Sign out.
Browser termination/reload preserves this intent and startup restores it automatically. Parameters
API ID/hash may be saved locally; interactive login challenges may not. Physical browser shutdown
stops execution and cannot preserve a live socket.
