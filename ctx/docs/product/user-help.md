# Telegram Desk User Help

- Path: `ctx/docs/product/user-help.md`
- Changed: `20261211`

This English copy is the accepted content for local help pages. It must be readable before Telegram login and without an Office attachment. Links below are local target URLs; the implementation must serve them directly and link back to the functional pages. They do not grant authority.

## Getting started — `/help/getting-started`

Telegram Desk lets an authorized AI use your Telegram account through your PDE Office. You stay in control of which operations each AI access may use. Access is experimental and invitation-only: [request an invitation](/contacts) to obtain access to your personal Office before following these steps.

An authorized AI can read and search available chats and, when allowed, send text, edit or forward text messages, and mark history as read. Access applies across chats available to your account, subject to Telegram's own restrictions; it cannot be limited to individual chats here. Search coverage depends on Telegram and may be incomplete. Session material stays in this browser's effective storage context and can be accessed by trusted scripts in that context. Browser suspension can interrupt background execution.

1. Open [Telegram settings](/account), enter your Telegram application credentials and connect your account using QR or phone login. Follow Telegram's prompts. A login code or two-step password is used only for that login.
2. Copy this Desk’s origin from your browser address bar, then choose Add Desk in your Office and enter it.
3. Before authorizing AI, open [Access](/pde/access), select **Default policy**, and review the attachment’s Default Exposition. A new attachment initially selects all eleven operations, including sending, editing and forwarding messages and marking history read. Change and save the default if needed. This selection is not itself Gate authorization or an existing Consumer Policy.
4. Authorize your AI through Gate and Office only if you intend to use it. A first valid request creates a missing Consumer Policy from the attachment’s current saved default; existing Policies are preserved. Review the AI’s saved Policy in [Access](/pde/access) before relying on it. See [Managing AI access](/help/ai-access).

These are separate steps. Connecting Telegram alone does not authorize an AI; an Office attachment or saved Policy alone does not prove that the AI is authorized or that Telegram is ready. See [Troubleshooting](/help/troubleshooting).

## Connecting Telegram and Office — `/help/connect`

In [Telegram settings](/account), provide your Telegram API ID and hash and choose QR or phone login. For QR login, scan the displayed code with Telegram and complete any two-step verification prompt. For phone login, use the delivery method Telegram reports and enter the code; a request for a code does not confirm delivery. Your application credentials and session are stored in this browser's effective storage context. Trusted scripts in that context can access them; use a browser and device you trust.

The first Telegram authorization requires your interaction. With a previously authorized session and restoration enabled, the Telegram Resource can restore when Office starts in the same browser storage context. The standalone Telegram Desk page does not need to remain open while Office uses Telegram. Closing that page is different from explicitly closing the connection or logging out. A saved session alone does not prove that Telegram is ready.

Copy this Desk’s origin from your browser address bar (scheme and host). In your existing Office, choose Resources and Desks → Add Desk, paste the origin and review the attachment. The normal authenticated Add Desk journey establishes Gate trust as part of that deliberate action; independent trust administration retains its applicable safeguards. A saved relationship does not prove a live connection. A different browser storage partition may be a different Desk installation.

Account management offers separate actions to close the connection, log out, and remove Telegram data. Close or reconnect the session, log out, remove Telegram data, detach Office and reset PDE data only when you intend their distinct effects. Resetting PDE data creates a new Desk identity and removes its relationships and Policies but keeps Telegram settings and session. Read the control's warning before confirming. [Getting started](/help/getting-started) · [Troubleshooting](/help/troubleshooting)

## Managing AI access — `/help/ai-access`

After you explicitly approve an AI through Gate, open standalone [Access](/pde/access), select the Office, then choose the AI under Policy. Check the Office and Account shown, change the operations, then choose Review changes and Save changes. Until the Desk confirms the save, the saved access remains in effect. This changes only that enrollment on this Desk. Select Default policy to choose the starting operations for new enrollments; saving it does not change existing Policies. A new attachment initially defaults to all eleven operations currently available: seven read operations and four actions that send text, edit a message, forward text-only messages, or mark history read. Read and search can expose information across chats available to your connected account. There is no per-chat restriction. Telegram's own restrictions still apply. Open operation details for descriptions and technical information.

Existing selections, including an empty selection, stay as saved. New operations added later are not automatically allowed. For an existing enrollment, choose Allow all deliberately if you want the current complete catalog, or Deny all to clear the selection; review and save to apply either choice. Denying all keeps the enrollment. Removing the enrollment deletes its Policy; a later valid request can recreate it with the then-current default. To stop Gate admission, manage the relevant Permission in Gate as well. If the saved state is stale or unavailable, refresh and review it before retrying; an unconfirmed save is not proof of success.

A saved change governs new invocation admissions immediately; work already admitted may still complete. Your AI may optionally refresh its MCP tools list to see current availability. An old cached tool list does not grant permission. Telegram must also be ready for an authorized action to work. [Connecting Telegram and Office](/help/connect) · [Troubleshooting](/help/troubleshooting)

## Troubleshooting — `/help/troubleshooting`

- **Telegram is not ready:** Open [Telegram settings](/account), inspect the session status and follow its next step. Check credentials and connectivity. For QR problems, retry or use phone login; for a code, follow the reported delivery method and wait if Telegram reports a rate limit.
- **No AI enrollment appears:** Complete the Gate and Office authorization journey first. The Policy editor cannot create an authorization. Check that you are viewing the intended browser installation and Office context.
- **An operation is refused:** Check the selected enrollment's saved Policy and the Gate Permission separately. A cached tool list may be stale; optionally refresh it in your AI application. Check Telegram readiness independently.
- **Office or local information is unavailable:** Use [Connections](/pde/connections) and [Activity](/pde/activity) to inspect the available scoped evidence. A saved attachment is not a live channel, and unavailable information is not an empty Policy. Refresh when available.
- **An action has an unknown outcome:** Check Telegram before deciding whether to try again; it may already have taken effect. The Desk does not automatically repeat an uncertain effect.

For technical details, use scoped Telegram diagnostics on the Telegram page and common PDE diagnostics in Connections or Activity. Do not share login codes, passwords, API hashes or session material. [Getting started](/help/getting-started) · [Managing AI access](/help/ai-access)

When Office opens Access for a Desk, it selects the Office locally in a separate tab. If that selection is invalid or unknown, check the intended Desk attachment; it does not grant access or silently select all Offices. Closing this tab does not itself close the Office's Desk execution channel.
