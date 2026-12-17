# Telegram Desk User Help

- Path: `ctx/docs/product/user-help.md`
- Changed: `20261211`

This English content contract governs local help pages. They remain readable before Telegram login and Office attachment, without PDE Runtime. Common PDE concepts and resource-independent procedures belong to pde.network; local Help owns Telegram setup, operation scope, access and limitations.

## Getting started — `/help/getting-started`

Telegram setup is independent of Office. Experimental PDE early access is invitation-only; [request an invitation](/contacts) for help with Office access, but an invitation is not required to configure Telegram.

1. Configure and connect your account in [Telegram settings](/account); see [Connecting Telegram](/help/connect).
2. Obtain access to your Office using the [Office guide](https://pde.network/docs/office).
3. Add this configured Desk from Office using [Add a Desk](https://pde.network/docs/add-desk).
4. Before authorizing AI or its first valid request, review and save starting access. A new attachment initially selects all eleven supported operations, including four state-changing actions. See [Managing AI access](/help/ai-access) and the [common access guide](https://pde.network/docs/ai-access). This selection is not itself Gate authorization or an existing Consumer Policy.
5. [Connect your AI](https://pde.network/docs/connect-ai). For a first read-only task, ask which Telegram account is connected and compare the answer with the actual connected identity; see [Using AI](https://pde.network/docs/using-ai).

Connecting Telegram alone does not authorize AI. Access applies across chats available to your account, subject to Telegram's restrictions; individual-chat filtering is unavailable. Search can be incomplete. Session material in this browser's effective storage context is accessible to trusted scripts; browser suspension can interrupt execution. [Troubleshooting](/help/troubleshooting).

## Connecting Telegram and Office — `/help/connect`

Before connecting, understand that Telegram Desk is a full third-party Telegram client session, not a bot. It can access chats available to your account. AI operation permissions do not limit the underlying Telegram client, and there is no per-chat restriction. Connecting Telegram does not authorize AI. PDE does not give Telegram credentials to AI, but AI can receive permitted operation results. Your browser and JavaScript delivered by this site's origin can access the credentials and session; local storage does not protect them from compromised browser or site code. Open source does not prove which code this site serves.

To get your application credentials, sign in at the official [Telegram application portal](https://my.telegram.org/), open **API development tools**, and complete the application form. Copy your API ID and API hash to [Telegram settings](/account). See Telegram's [application instructions](https://core.telegram.org/api/obtaining_api_id). Keep the hash, login codes, two-step verification password and session private. Choose QR login and scan the code using Telegram, or choose phone login and follow the delivery method Telegram reports. Complete two-step verification when prompted. A code request does not confirm delivery.

After connecting, check the account identity and choose **Check Telegram session**. A successful fresh check shows when Telegram responded and current-session details, when available. Compare these with **Settings → Devices** in an official Telegram app. To revoke access independently, terminate the matching session there. Return to Desk and check again: a failed check means access is unverified, not necessarily that revocation was confirmed. Reconnect if needed.

**Close connection** stops this connection and automatic restoration, while preserving saved session data; it does not log out. **Log out** requests Telegram to revoke the session; success requires Telegram's acknowledgment. If no connection is available or the outcome is uncertain, check Devices in Telegram. **Remove local Telegram data** deletes this browser context's credentials, session and cache; it does not confirm that Telegram revoked the session. These actions do not alter AI permissions.

The first Telegram authorization requires your interaction. With a previously authorized session and restoration enabled, the Telegram Resource can restore when Office starts in the same browser storage context. The standalone Telegram Desk page does not need to remain open while Office uses Telegram. Closing that page is different from explicitly closing the connection or logging out. A saved session alone does not prove that Telegram is ready.

For Office attachment and Gate access, follow the common [Add a Desk](https://pde.network/docs/add-desk) and [AI access](https://pde.network/docs/ai-access) guides. A saved relationship does not prove a live connection. A different browser storage partition may be a different Desk installation.

Account management offers separate actions to close the connection, log out, and remove Telegram data. Close or reconnect the session, log out, remove Telegram data, detach Office and reset PDE data only when you intend their distinct effects. Resetting PDE data creates a new Desk identity and removes its relationships and Policies but keeps Telegram settings and session. Read the control's warning before confirming. [Getting started](/help/getting-started) · [Troubleshooting](/help/troubleshooting)

## Managing AI access — `/help/ai-access`

Before authorizing AI or its first valid request, open [Access](/pde/access), select the Office and Default policy, review the starting operations and save any changes. Saving the default does not change existing Policies. After explicitly approving an AI through Gate, select the AI under Policy to manage that enrollment independently. Check the Office and Account shown, change operations, then choose Review changes and Save changes. Until the Desk confirms the save, saved access remains in effect. See the common [AI access](https://pde.network/docs/ai-access) and [trust](https://pde.network/docs/trust) guides. A new attachment initially defaults to all eleven operations currently available: seven read operations and four actions that send text, edit a message, forward text-only messages, or mark history read. Read and search can expose information across chats available to your connected account. There is no per-chat restriction. Telegram's own restrictions still apply. Reads and search return text projections and flag non-text content without returning it; search coverage depends on Telegram and may be incomplete. Forwarding accepts messages inspected as text-only. Results returned to AI can be read by that AI. Open operation details for descriptions and technical information.

Existing selections, including an empty selection, stay as saved. New operations added later are not automatically allowed. For an existing enrollment, choose Allow all deliberately if you want the current complete catalog, or Deny all to clear the selection; review and save to apply either choice. Denying all keeps the enrollment. Removing the enrollment deletes its Policy; a later valid request can recreate it with the then-current default. To stop Gate admission, manage the relevant Permission in Gate as well. If the saved state is stale or unavailable, refresh and review it before retrying; an unconfirmed save is not proof of success.

A saved change governs new invocation admissions immediately; work already admitted may still complete. Your AI may optionally refresh its MCP tools list to see current availability. An old cached tool list does not grant permission. Telegram must also be ready for an authorized action to work. [Connecting Telegram and Office](/help/connect) · [Troubleshooting](/help/troubleshooting)

## Troubleshooting — `/help/troubleshooting`

- **Telegram is not ready:** Open [Telegram settings](/account), inspect the session status and follow its next step. Check credentials and connectivity. For QR problems, retry or use phone login; for a code, follow the reported delivery method and wait if Telegram reports a rate limit.
- **No AI enrollment appears:** Complete the Gate and Office authorization journey first. The Policy editor cannot create an authorization. Check that you are viewing the intended browser installation and Office context.
- **An operation is refused:** Check the selected enrollment's saved Policy and the Gate Permission separately. A cached tool list may be stale; optionally refresh it in your AI application. Check Telegram readiness independently.
- **Office or local information is unavailable:** Use [Connections](/pde/connections) and [Activity](/pde/activity) to inspect the available scoped evidence. A saved attachment is not a live channel, and unavailable information is not an empty Policy. Refresh when available.
- **Search is incomplete:** Telegram controls search coverage; missing results do not prove a message is absent.
- **An action has an unknown outcome:** Check Telegram before deciding whether to try again; it may already have taken effect. The Desk does not automatically repeat an uncertain effect.

For technical details, use scoped Telegram diagnostics on the Telegram page and common PDE diagnostics in Connections or Activity. Do not share login codes, passwords, API hashes or session material. [Getting started](/help/getting-started) · [Managing AI access](/help/ai-access)

When Office opens Access for a Desk, it selects the Office locally in a separate tab. If that selection is invalid or unknown, check the intended Desk attachment; it does not grant access or silently select all Offices. Closing this tab does not itself close the Office's Desk execution channel.
