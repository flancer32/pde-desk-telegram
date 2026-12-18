# Telegram Desk User Help

- Path: `ctx/docs/product/user-help.md`
- Changed: `20261218`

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

Telegram Desk is a third-party user client. Its session is stored in this browser; trust your browser and the code served by this site. Connecting Telegram does not authorize AI. You can independently revoke the session in the official Telegram app under Settings → Devices. Read [Telegram access: risks and control](/help/security) before connecting.

To get your application credentials, sign in at the official [Telegram application portal](https://my.telegram.org/), open **API development tools**, and complete the application form. Copy your API ID and API hash to [Telegram settings](/account). See Telegram's [application instructions](https://core.telegram.org/api/obtaining_api_id). Keep the hash, login codes, two-step verification password and session private. Choose QR login and scan the code using Telegram, or choose phone login and follow the delivery method Telegram reports. Complete two-step verification when prompted. A code request does not confirm delivery.

After connecting, check your account identity. Desk checks the session automatically; you can refresh the result or retry a failed check. See [Telegram access: risks and control](/help/security) for verification, independent revocation and the effects of each account action.

The first Telegram authorization requires your interaction. With a previously authorized session and restoration enabled, the Telegram Resource can restore when Office starts in the same browser storage context. The standalone Telegram Desk page does not need to remain open while Office uses Telegram. Closing that page does not itself disconnect Telegram. A saved session alone does not prove that Telegram is ready.

For Office attachment and Gate access, follow the common [Add a Desk](https://pde.network/docs/add-desk) and [AI access](https://pde.network/docs/ai-access) guides. A saved relationship does not prove a live connection. A different browser storage partition may be a different Desk installation.

Use Disconnect Telegram to end this Desk’s Telegram session and remove saved Telegram credentials and local Telegram data from this browser. After complete removal, connecting again requires setup and authorization. If cleanup or revocation is incomplete, an explicit Connect or Reconnect may reuse a still-valid authorization. Desk attempts local shutdown and removal immediately, without waiting for Telegram. If termination is not confirmed, check Devices in Telegram. If local cleanup is blocked or fails, close other Desk views and retry cleanup. These actions do not change AI permissions or undo past actions. Detaching Office and resetting PDE data have different effects. Resetting PDE data creates a new Desk identity and removes its relationships and Policies but keeps Telegram settings and session. Read the control's warning before confirming. [Getting started](/help/getting-started) · [Troubleshooting](/help/troubleshooting)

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


## Trust information architecture

The public trust resources are available before Telegram authorization and without JavaScript or PDE Runtime. Use mobile-first presentation, plain language and progressive disclosure. Each page owns one primary question; other pages link to it rather than repeating its full content. Preserve existing routes and shared `/pde/*` contracts.

- `/help/security` is a short navigation hub linking to revocation, security model and independent inspection.
- `/help/security/revoke` explains how to identify and end the correct Desk session independently in the official Telegram app: Settings → Devices, matching available session details, selecting the matching session and confirming termination. Explain that an already authorized Telegram device may be needed, that Desk and its developer are not needed for this action, and that previously shared information and actions cannot be undone. Link relevant official Telegram guidance. Use the three Person-supplied anonymized Android screenshots for Telegram Settings, the active sessions list, and the selected session details with the Terminate Session button. The third screenshot does not show a subsequent confirmation dialog; do not describe it as one. Do not fabricate screenshots. A failed Desk check alone does not establish revocation. Explain the distinct outcomes of ending a session in Telegram, Disconnect Telegram, and retrying incomplete local cleanup: Disconnect requests provider revocation and local cleanup independently; full completion requires confirmation of both, and closing other Desk views may help retry blocked cleanup. These actions do not change AI permissions.
- `/help/security/model` explains the browser storage and served-code trust boundary, the Telegram client session and its account-wide privileges subject to Telegram restrictions, the absence of chat-level filtering, Office messaging, and how AI Operation policies differ from the underlying session. A concise diagram leads into expandable detail and residual risks. Connecting Telegram alone does not authorize AI. Access already granted to AI can expose results and already admitted work may complete. Do not promise absolute security. Explain that ending a Telegram session does not change AI permissions.
- `/help/security/source` offers two distinct inspection scenarios: reviewing the five public PDE source repositories and inspecting the application delivered to Chrome DevTools. List and link `pde-desk-telegram`, `pde-desk-app-web`, `pde-desk-core`, `pde-desk-api`, and `pde-wire`, with a dependency diagram. Supply copyable privacy-safe prompts and relevant official Chrome documentation. Recommend a clean browser profile and inspection before connecting an account; instruct people not to read, extract or transmit credentials, session material or personal data. Published source does not prove which executable code a site delivers, and either inspection can miss problems. The reported Gemini experiment demonstrates feasibility, not certification or complete coverage.
- `/about` presents Alex Gusev in the first person, his location in Riga, Latvia, professional background, PDE role and responsibility for released software including agent-written code. Link GitHub, Wired Geese and direct contact; use the Person-supplied photograph as a locally hosted asset. Keep Contacts and Legal consistent without inventing guarantees or removing statutory rights.

The home retains its hero, conversion actions and examples. A compact block between hero and examples links the four trust foundations to their owning pages: independent phone revocation, browser session and Telegram connection, independent AI inspection, and developer accountability. Preserve the existing value proposition and invitation-only qualification.

The Help index, getting-started, connection, AI access and troubleshooting pages link to relevant trust resources without duplicating them. Account offers a contextual revocation-guide link before and after authorization, preserving its accepted functional UX. Direct navigation and refresh work for each route; do not duplicate navigation entries.

Telegram Resource supplies a device label containing the Desk hostname to help a Person identify a session in Telegram. This is a client-provided hint, not proof of origin or a unique identifier; multiple sessions may share it. The Person compares available device and activity details and avoids terminating an ambiguous session. Telegram controls its presentation, and existing session labels may not update. This requirement does not alter shared PDE contracts.

The published model must use evidence-backed claims. The target architecture is not evidence that a specific deployment behaved as intended. Verify browser storage, Office messaging, Telegram transport and network behavior, restoration, and independent revocation followed by failed operations using authorized sessions; do not publish secrets or personal data. Where evidence is unavailable, state the limitation rather than presenting an assumption as observed fact.
