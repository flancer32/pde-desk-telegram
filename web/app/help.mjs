/** @namespace Pde_Desk_Telegram_Web_app_help
 * @description Provides local Telegram Desk help content.
 */
/** @param {string} heading @param {string} content */
const page = (heading, content) => Object.freeze({heading, content});

/** Accepted local help content. Keep links local so the pages work without login or Office attachment. */
export const HELP_PAGES = Object.freeze({
    '/help': page('Help', `
        <p>These guides explain Telegram account setup, using Telegram through a PDE Office, and managing AI access.</p>
        <ul>
            <li><a href="/help/getting-started">Getting started</a></li>
            <li><a href="/help/connect">Connecting Telegram and Office</a></li>
            <li><a href="/help/ai-access">Managing AI access</a></li>
            <li><a href="/help/troubleshooting">Troubleshooting</a></li>
        </ul>
        <p><a href="/account">Telegram account</a></p>
    `),
    '/help/getting-started': page('Getting started', `
        <p>Telegram Desk lets an authorized AI use your Telegram account through your PDE Office. You stay in control of which operations each AI access may use.</p>
        <ol>
            <li>Open the <a href="/account">Telegram account</a> page, enter your Telegram application credentials and connect your account using QR or phone login. Follow Telegram's prompts. A login code or two-step password is used only for that login.</li>
            <li>To copy the Desk address, use its origin (scheme and host) from the browser address bar. In your Office choose Resources and Desks → Add Desk, paste the address and review the attachment.</li>
            <li>Authorize your AI through your Gate and Office. Review the access offered and approve only if you intend to use it.</li>
            <li>Return to <a href="/pde/access">Access</a> to review the AI's Policy. See <a href="/help/ai-access">Managing AI access</a>.</li>
        </ol>
        <p>These are separate steps. Connecting Telegram alone does not authorize an AI; an Office attachment or saved Policy alone does not prove that the AI is authorized or that Telegram is ready. See <a href="/help/troubleshooting">Troubleshooting</a>.</p>
    `),
    '/help/connect': page('Connecting Telegram and Office', `
        <p>On the <a href="/account">Telegram account</a> page, provide your Telegram API ID and hash and choose QR or phone login. For QR login, scan the displayed code with Telegram and complete any two-step verification prompt. For phone login, use the delivery method Telegram reports and enter the code; a request for a code does not confirm delivery. Your application credentials and session are stored in this browser's effective storage context. Trusted scripts in that context can access them; use a browser and device you trust.</p>
        <p>The first Telegram authorization requires your interaction. With a previously authorized session and restoration enabled, the Telegram Resource can restore when Office starts in the same browser storage context. The standalone Telegram Desk page does not need to remain open while Office uses Telegram. Closing that page is different from explicitly closing the connection or logging out. A saved session alone does not prove that Telegram is ready.</p>
        <p>To copy the Desk address, use its origin (scheme and host) from the browser address bar. In your existing Office, choose Resources and Desks → Add Desk, paste the address and review the attachment in the normal authenticated journey. Gate trust is established as part of the applicable Add Desk flow; inspect saved Office relationships in <a href="/pde/connections">Connections</a>. A saved relationship does not prove a live connection. A different browser storage partition may be a different Desk installation.</p>
        <p>Close or reconnect the session, log out, remove Telegram data, detach Office and reset PDE data only when you intend their distinct effects. Resetting PDE data creates a new Desk identity and removes its relationships and Policies but keeps Telegram settings and session. Read the control's warning before confirming.</p>
        <p><a href="/help/getting-started">Getting started</a> · <a href="/help/troubleshooting">Troubleshooting</a></p>
    `),
    '/help/ai-access': page('Managing AI access', `
        <p>After you explicitly approve an AI through Gate, open <a href="/pde/access">Access</a>, select the Office, then choose the AI under Policy. Change the operations, choose Review changes, and confirm Save changes. Until the Desk confirms the save, the saved access remains in effect. This changes only that enrollment on this Desk; it does not create Consumer Access.</p>
        <p>Select Default policy to choose the starting operations for new enrollments. A new attachment initially defaults to all eleven operations currently available: seven read operations and four actions that send text, edit a message, forward text-only messages, or mark history read. New Consumer Policies use the saved Default policy when their first valid request arrives; existing Policies, including empty ones, remain unchanged. Read and search can expose information across chats available to your connected account. There is no per-chat restriction. Telegram's own restrictions still apply.</p>
        <p>Existing selections, including an empty selection, stay as saved. New operations added later are not automatically allowed. For an existing enrollment, choose Allow all deliberately if you want the current complete catalog, or remove individual operations. Clear the selection and save to deny all operations locally while the enrollment remains. Deleting the enrollment removes its Policy; a later valid request can recreate it with the then-current default. To stop Gate admission, manage the relevant Permission in Gate as well.</p>
        <p>A saved change governs new invocation admissions immediately; work already admitted may still complete. Your AI may optionally refresh its MCP tools list to see current availability. An old cached tool list does not grant permission. Telegram must also be ready for an authorized action to work.</p>
        <p><a href="/help/connect">Connecting Telegram and Office</a> · <a href="/help/troubleshooting">Troubleshooting</a></p>
    `),
    '/help/troubleshooting': page('Troubleshooting', `
        <ul>
            <li><strong>Telegram is not ready:</strong> Open the <a href="/account">Telegram account</a> page, inspect the session status and follow its next step. Check credentials and connectivity. For QR problems, retry or use phone login; for a code, follow the reported delivery method and wait if Telegram reports a rate limit.</li>
            <li><strong>No AI enrollment appears:</strong> Complete the Gate and Office authorization journey first. The Policy editor cannot create an authorization. Check that you are viewing the intended browser installation and Office context.</li>
            <li><strong>An operation is refused:</strong> Check the selected enrollment's saved Policy and the Gate Permission separately. A cached tool list may be stale; optionally refresh it in your AI application. Check Telegram readiness independently.</li>
            <li><strong>Office or local information is unavailable:</strong> Use <a href="/pde/connections">Connections</a> and <a href="/pde/activity">Activity</a> to inspect the available scoped evidence. A saved attachment is not a live channel, and unavailable information is not an empty Policy. Refresh when available.</li>
            <li><strong>An action has an unknown outcome:</strong> Check Telegram before deciding whether to try again; it may already have taken effect. The Desk does not automatically repeat an uncertain effect.</li>
        </ul>
        <p>For technical details, use scoped Telegram diagnostics on the Telegram page and common PDE diagnostics in Settings. Do not share login codes, passwords, API hashes or session material. <a href="/help/getting-started">Getting started</a> · <a href="/help/ai-access">Managing AI access</a></p>
    `),
});

export const HELP_ROUTES = Object.freeze(Object.keys(HELP_PAGES));
export function HelpRoutes() { return HELP_ROUTES; }

/** @param {string} route @returns {{route:string,title:string,heading:string,html:string}} */
export function renderHelpPage(route) {
    const value = Object.hasOwn(HELP_PAGES, route) ? HELP_PAGES[/** @type {keyof typeof HELP_PAGES} */ (route)] : undefined;
    if (!value) throw Error(`Unknown help route: ${route}`);
    return Object.freeze({route, title: `${value.heading} · Telegram Desk`, heading:value.heading, html:value.content});
}

/** @param {string} route @returns {string} */
export function renderHelpDocument(route) {
    const pageData = renderHelpPage(route);
    return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${pageData.title}</title><link rel="stylesheet" href="/pde/desk/desk.css"></head><body><main class="desk-public"><h1>${pageData.heading}</h1>${pageData.html}</main></body></html>`;
}
