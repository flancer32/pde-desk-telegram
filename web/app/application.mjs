import {adapter, session, createSetup} from './resource.mjs';
import {createDiagnostic, safeErrorSummary} from './resource/diagnostics.mjs';
import {definitions} from './definition.mjs';
import {DESK_NAVIGATION} from './help.mjs';
export const adapters = [adapter];
export const defaultExposition = Object.freeze(Object.keys(definitions));
export const synchronizeDefaultExposition = true;
export const presentation = {mount({document, container, capabilities, route:initialRoute, ready}) {
    const startup = createDiagnostic('startup');
    startup('resource-ui: initializing');
    if (typeof ready !== 'function') throw Error('Desk loading readiness callback is unavailable');
    if (!capabilities || typeof capabilities.readLocalInstallation !== 'function')
        throw Error('Desk infrastructure capabilities are unavailable');
    document.title = 'Telegram Desk';

    const stylesheet = document.createElement('link');
    stylesheet.rel = 'stylesheet';
    stylesheet.href = '/own/assets/application.css';
    document.head.append(stylesheet);

    const deskStylesheet = document.createElement('link');
    deskStylesheet.rel = 'stylesheet';
    deskStylesheet.href = '/pde/desk/desk.css';
    document.head.append(deskStylesheet);

    const icon = document.createElement('link');
    icon.rel = 'icon';
    icon.type = 'image/png';
    icon.href = '/own/assets/application-mark.png';
    document.head.append(icon);

    const header = document.createElement('header');
    header.className = 'telegram-header';
    const mark = document.createElement('img');
    mark.className = 'telegram-mark';
    mark.src = '/own/assets/application-mark.png';
    mark.alt = '';
    const title = document.createElement('h1');
    title.textContent = 'Telegram Desk';
    const identity = document.createElement('div');
    const association = document.createElement('p');
    association.className = 'telegram-association';
    association.textContent = 'An independent application in the PDE Network';
    identity.append(title, association);
    header.append(mark, identity);

    const nav = document.createElement('nav');
    nav.className = 'telegram-navigation';
    nav.setAttribute('aria-label', 'Telegram Desk');
    for (const [route, label] of DESK_NAVIGATION) {
        const link = document.createElement('a');
        link.href = route;
        link.dataset.deskRoute = route;
        link.textContent = label;
        nav.append(link);
    }

    const content = document.createElement('div');
    content.className = 'telegram-content';
    const dashboardPage = document.createElement('section');
    dashboardPage.className = 'telegram-dashboard';
    dashboardPage.setAttribute('aria-labelledby', 'dashboard-heading');
    const dashboardHeading = document.createElement('h2');
    dashboardHeading.id = 'dashboard-heading';
    dashboardHeading.textContent = 'Telegram Dashboard';
    const dashboardStatus = document.createElement('section');
    dashboardStatus.className = 'telegram-dashboard-status';
    dashboardStatus.setAttribute('aria-live', 'polite');
    const dashboardSections = document.createElement('div');
    dashboardSections.className = 'telegram-dashboard-grid';
    const refresh = document.createElement('button');
    refresh.type = 'button';
    refresh.textContent = 'Refresh local information';
    const dashboardNext = document.createElement('section');
    dashboardNext.className = 'telegram-dashboard-next';
    dashboardNext.setAttribute('aria-labelledby', 'dashboard-next-heading');
    const dashboardNextHeading = document.createElement('h3');
    dashboardNextHeading.id = 'dashboard-next-heading';
    dashboardNextHeading.textContent = 'What to do next';
    const nextContent = document.createElement('p');
    dashboardNext.append(dashboardNextHeading, nextContent);
    const dashboardHelp = document.createElement('a');
    dashboardHelp.href = '/help/getting-started';
    dashboardHelp.textContent = 'Read Getting started';
    dashboardNext.append(dashboardHelp);
    dashboardPage.append(dashboardHeading, dashboardNext, dashboardStatus, dashboardSections, refresh);

    const monitorPage = document.createElement('section');
    monitorPage.className = 'telegram-monitor';
    monitorPage.setAttribute('aria-labelledby', 'monitor-heading');
    const monitorHeading = document.createElement('h2');
    monitorHeading.id = 'monitor-heading';
    monitorHeading.textContent = 'Telegram Monitor';
    const monitorIntro = document.createElement('p');
    monitorIntro.textContent = 'What Telegram currently knows about its operation.';
    const monitorStatus = document.createElement('section');
    monitorStatus.className = 'telegram-monitor-status';
    monitorStatus.setAttribute('aria-live', 'polite');
    const monitorSections = document.createElement('div');
    monitorSections.className = 'telegram-monitor-grid';
    const monitorRefresh = document.createElement('button');
    monitorRefresh.type = 'button';
    monitorRefresh.textContent = 'Refresh Monitor';
    monitorPage.append(monitorHeading, monitorIntro, monitorStatus, monitorSections, monitorRefresh);
    const monitorHelp = document.createElement('p');
    const monitorHelpLink = document.createElement('a');
    monitorHelpLink.href = '/help/troubleshooting';
    monitorHelpLink.textContent = 'Read Troubleshooting';
    monitorHelp.append(monitorHelpLink);
    monitorPage.insertBefore(monitorHelp, monitorStatus);

    const connectPage = document.createElement('section');
    connectPage.className = 'telegram-connect';
    connectPage.setAttribute('aria-labelledby', 'connect-heading');
    const connectHeading = document.createElement('h2');
    connectHeading.id = 'connect-heading';
    connectHeading.textContent = 'Make Telegram available through PDE';
    const connectStatus = document.createElement('p');
    connectStatus.className = 'telegram-connect-status';
    connectStatus.setAttribute('role', 'status');
    connectStatus.setAttribute('aria-live', 'polite');

    const officeSection = document.createElement('section');
    officeSection.className = 'telegram-connect-primary';
    const officeHeading = document.createElement('h3');
    officeHeading.textContent = 'Connect to Office';
    const officeIntro = document.createElement('p');
    officeIntro.textContent = 'Add this Desk from your existing PDE Office. Opening this page does not attach Telegram or grant access.';
    const addressLabel = document.createElement('label');
    addressLabel.htmlFor = 'telegram-desk-address';
    addressLabel.textContent = 'Telegram Desk address';
    const addressRow = document.createElement('div');
    addressRow.className = 'telegram-connect-address';
    const address = document.createElement('input');
    address.id = 'telegram-desk-address';
    address.type = 'text';
    address.readOnly = true;
    address.value = document.defaultView?.location?.origin ?? globalThis.location?.origin ?? '';
    address.setAttribute('aria-describedby', 'telegram-copy-status');
    const copy = document.createElement('button');
    copy.type = 'button';
    copy.textContent = 'Copy address';
    const copyStatus = document.createElement('p');
    copyStatus.id = 'telegram-copy-status';
    copyStatus.setAttribute('role', 'status');
    addressRow.append(address, copy);
    const officeSteps = document.createElement('ol');
    for (const text of [
        'Copy the Desk address above.',
        'Open Office → Resources and Desks → Add Desk, paste the address and review the proposed attachment.',
        'Adding Desk starts the authenticated Office–Desk connection. Gate trust and Consumer access remain separate.',
    ]) {
        const item = document.createElement('li'); item.textContent = text; officeSteps.append(item);
    }
    officeSection.append(officeHeading, officeIntro, addressLabel, addressRow, copyStatus, officeSteps);
    copy.addEventListener('click', async() => {
        try {
            const clipboard = document.defaultView?.navigator?.clipboard ?? globalThis.navigator?.clipboard;
            if (!clipboard?.writeText || !address.value) throw Error('Clipboard access is unavailable');
            await clipboard.writeText(address.value);
            copyStatus.textContent = 'Telegram address copied.';
        } catch {
            address.focus(); address.select();
            copyStatus.textContent = 'Could not copy the address. Select and copy it from the field above.';
        }
    });

    const trustSection = document.createElement('section');
    trustSection.className = 'telegram-connect-secondary';
    const trustHeading = document.createElement('h3'); trustHeading.textContent = 'Gate Trust';
    const trustText = document.createElement('p');
    trustText.textContent = 'Gate trust is separate from Office attachment and Consumer access; a saved trust record does not show current connectivity.';
    trustSection.append(trustHeading, trustText);

    const consumerSection = document.createElement('section');
    consumerSection.className = 'telegram-connect-secondary';
    const consumerHeading = document.createElement('h3'); consumerHeading.textContent = 'Consumer Access';
    const consumerText = document.createElement('p');
    consumerText.textContent = 'Consumer Access is authorized separately through Gate and Office; a saved local Policy is not proof of authorization.';
    consumerSection.append(consumerHeading, consumerText);

    const localHeading = document.createElement('h3'); localHeading.textContent = 'Information saved locally';
    const localContent = document.createElement('div');
    localContent.className = 'telegram-connect-local';
    const localRefresh = document.createElement('button');
    localRefresh.type = 'button'; localRefresh.textContent = 'Refresh local information';
    const technical = document.createElement('details');
    const technicalSummary = document.createElement('summary'); technicalSummary.textContent = 'Optional technical details';
    const technicalContent = document.createElement('pre');
    technical.append(technicalSummary, technicalContent);
    const telegramSettingsLink=document.createElement('a'); telegramSettingsLink.href='/pde/settings';
    telegramSettingsLink.dataset.deskRoute='/pde/settings'; telegramSettingsLink.textContent='Open Telegram account settings';
    const telegramSettingsInfo=document.createElement('p');
    telegramSettingsInfo.textContent='Telegram credentials, connection lifecycle, and local data controls are managed in Settings. They are independent of Office attachment, Gate Trust, and Consumer Access.';
    connectPage.append(connectHeading, connectStatus, telegramSettingsInfo, telegramSettingsLink, officeSection, trustSection, consumerSection,
        localHeading, localContent, localRefresh, technical);
    const connectHelp = document.createElement('p');
    const connectHelpLink = document.createElement('a');
    connectHelpLink.href = '/help/connect';
    connectHelpLink.textContent = 'Read Connecting Telegram and Office';
    connectHelp.append(connectHelpLink);
    connectPage.insertBefore(connectHelp, officeSection);

    const settingsPage = document.createElement('section');
    settingsPage.className = 'telegram-settings';
    settingsPage.setAttribute('aria-labelledby', 'telegram-settings-heading');
    const settingsHeading = document.createElement('h2');
    settingsHeading.id = 'telegram-settings-heading';
    settingsHeading.textContent = 'Settings';
    const settingsHelp = document.createElement('p');
    const settingsHelpLink = document.createElement('a');
    settingsHelpLink.href = '/help/connect';
    settingsHelpLink.textContent = 'Read Connecting Telegram and Office';
    settingsHelp.append(settingsHelpLink);
    const resourceSection = document.createElement('section');
    resourceSection.className = 'telegram-settings-primary';
    const resourceHeading = document.createElement('h3');
    resourceHeading.textContent = 'Telegram account';
    const resourceDescription = document.createElement('p');
    resourceDescription.textContent = 'Resource readiness and account controls for this browser storage context.';
    const resourceState = document.createElement('p');
    resourceState.className = 'telegram-settings-state';
    resourceState.setAttribute('role', 'status');
    const resourceContainer = document.createElement('div');
    resourceContainer.className = 'telegram-resource-settings';
    const accountHeading = document.createElement('h3'); accountHeading.textContent = 'Telegram account and local session';
    const setupRoot = document.createElement('div'); setupRoot.className = 'telegram-account-setup';
    let resourceSettingsMounted = false;
    resourceSection.append(resourceHeading, resourceDescription, resourceState, accountHeading, setupRoot, resourceContainer);

    const connectionsSection = document.createElement('section');
    const connectionsHeading = document.createElement('h3');
    connectionsHeading.textContent = 'Connections and trust';
    const connectionsText = document.createElement('div');
    const connectionsRefresh = document.createElement('button');
    connectionsRefresh.type = 'button';
    connectionsRefresh.textContent = 'Refresh local information';
    connectionsSection.append(connectionsHeading, connectionsText, connectionsRefresh);
    const officeInspection = document.createElement('section');
    const officeInspectionHeading = document.createElement('h4');
    officeInspectionHeading.textContent = 'Office identities attached to this Desk';
    const officeInspectionStatus = document.createElement('p');
    officeInspectionStatus.setAttribute('role', 'status');
    const officeIdentityList = document.createElement('ul');
    officeInspection.append(officeInspectionHeading, officeInspectionStatus, officeIdentityList);
    const policiesSection = document.createElement('section');
    const policiesHeading = document.createElement('h3');
    policiesHeading.textContent = 'AI access';
    const policyHelp = document.createElement('p');
    const policyHelpLink = document.createElement('a');
    policyHelpLink.href = '/help/ai-access';
    policyHelpLink.textContent = 'Read Managing AI access';
    policyHelp.append(policyHelpLink);
    const policiesIntro = document.createElement('p');
    policiesIntro.textContent = 'Choose which Operations an existing Consumer may use. This changes only the selected Consumer on this Desk.';
    const policiesConsequences = document.createElement('p');
    policiesConsequences.textContent = 'Access applies across chats available to this Telegram account; there is no per-chat restriction. Write actions can send, edit or forward messages and mark history as read.';
    const policyEnrollmentHelp = document.createElement('p');
    policyEnrollmentHelp.textContent = 'If no enrollment is listed, first approve this Consumer Access through the Gate and Office access flow. Saving a Policy cannot create or activate Consumer Access.';
    const policyNotice = document.createElement('p');
    policyNotice.setAttribute('role', 'status');
    const policyEditorContainer = document.createElement('div');
    let policyEditor;
    policiesSection.append(policiesHeading, policyHelp, policyNotice, policyEditorContainer);

    const pdeResetSection = document.createElement('section');
    pdeResetSection.className = 'telegram-settings-pde-reset';
    const pdeResetHeading = document.createElement('h3');
    pdeResetHeading.textContent = 'Reset PDE data';
    const pdeResetDescription = document.createElement('p');
    pdeResetDescription.textContent = 'Creates a clean PDE Desk installation by removing its identity, Office relationships, Gate trust, Consumer Access and Policies. Telegram application settings and the Telegram session stay in this browser.';
    const pdeResetStatus = document.createElement('p');
    pdeResetStatus.setAttribute('role', 'status');
    pdeResetStatus.setAttribute('aria-live', 'polite');
    const pdeResetButton = document.createElement('button');
    pdeResetButton.type = 'button';
    pdeResetButton.textContent = 'Reset PDE data (keep Telegram data)';
    pdeResetButton.addEventListener('click', async() => {
        pdeResetButton.disabled = true;
        pdeResetStatus.textContent = 'Closing this Desk installation…';
        try {
            const result = await capabilities.resetDeskInstallation({onBlocked:() => {
                pdeResetStatus.textContent = 'PDE reset is waiting for another tab or Office window using this Desk. Close it to continue.';
            }});
            if (result.status === 'cancelled') {
                pdeResetButton.disabled = false;
                pdeResetStatus.textContent = 'PDE reset cancelled. No data was changed.';
            }
        } catch (error) {
            pdeResetButton.disabled = false;
            pdeResetStatus.textContent = `PDE data could not be reset: ${error instanceof Error ? error.message : String(error)}. Reload the Desk before retrying.`;
            appendTroubleshooting(pdeResetStatus);
        }
    });
    pdeResetSection.append(pdeResetHeading, pdeResetDescription, pdeResetButton, pdeResetStatus);

    const advanced = document.createElement('details');
    advanced.className = 'telegram-settings-advanced';
    const advancedSummary = document.createElement('summary');
    advancedSummary.textContent = 'Advanced administration';
    const advancedIntro = document.createElement('p');
    advancedIntro.textContent = 'Gate-key approval is a separate local action. Access Policies and installation records are managed by the Desk Runtime shared by this browser installation.';
    const contextNote = document.createElement('p');
    contextNote.textContent = 'An embedded Desk and a standalone Desk may use different storage partitions and installations. Opening another tab does not establish that it reaches the same installation.';
    const controls = document.createElement('div');
    controls.className = 'telegram-settings-admin-controls';

    const gateLabel = document.createElement('label');
    gateLabel.textContent = 'Gate public JWK (verify the key independently before approval)';
    const gateKey = document.createElement('textarea');
    gateKey.rows = 5;
    gateKey.spellcheck = false;
    gateLabel.append(gateKey);
    const trustGate = document.createElement('button');
    trustGate.type = 'button';
    trustGate.textContent = 'Approve Gate trust';
    trustGate.disabled = true;
    const trustAvailability = document.createElement('p');
    trustAvailability.id = 'telegram-gate-availability';
    trustAvailability.setAttribute('role', 'status');
    trustAvailability.textContent = 'Desk initialization has not completed.';
    trustGate.setAttribute('aria-describedby', trustAvailability.id);
    const trustResult = document.createElement('p');
    trustResult.setAttribute('role', 'status');
    trustGate.addEventListener('click', async() => {
        try {
            const publicJwk = JSON.parse(gateKey.value);
            const result = await capabilities.approveGateKey({publicJwk});
            trustResult.textContent = result.status === 'approved' ? 'Gate key approved locally.' : 'Gate approval cancelled.';
            renderSettings();
        } catch (error) {
            trustResult.textContent = `Gate key could not be approved: ${error instanceof Error ? error.message : String(error)}`;
            appendTroubleshooting(trustResult);
        }
    });

    const gateInspection=document.createElement('section');
    gateInspection.className='telegram-gate-identities';
    const gateInspectionHeading=document.createElement('h4');gateInspectionHeading.textContent='Gate identities trusted by this Desk';
    const gateInspectionStatus=document.createElement('p');gateInspectionStatus.setAttribute('role','status');
    const gateIdentityList=document.createElement('ul');
    gateInspection.append(gateInspectionHeading,gateInspectionStatus,gateIdentityList);

    controls.append(gateLabel, trustGate, trustAvailability, trustResult, gateInspection);
    advanced.append(advancedSummary, advancedIntro, contextNote, controls);

    const diagnostics = document.createElement('details');
    diagnostics.className = 'telegram-settings-diagnostics';
    const diagnosticsSummary = document.createElement('summary');
    diagnosticsSummary.textContent = 'Installation diagnostics and public identity';
    const installationDiagnostics = document.createElement('pre');
    diagnostics.append(diagnosticsSummary, installationDiagnostics);
    advanced.append(diagnostics);
    advanced.append(connectionsSection, officeInspection, pdeResetSection);
    settingsPage.replaceChildren(settingsHeading, settingsHelp, resourceSection, policiesSection, advanced);

    function appendTroubleshooting(container) {
        if (container.querySelector?.('a[href="/help/troubleshooting"]')) return;
        const link = document.createElement('a');
        link.href = '/help/troubleshooting';
        link.textContent = ' Read Troubleshooting';
        container.append(link);
    }

    function renderSettings() {
        let model;
        try {model = capabilities.readLocalInstallation();}
        catch {model = {status:'unavailable'};}
        const availability = capabilities.getAdminAvailability();
        trustGate.disabled = !availability.trust.available;
        trustAvailability.textContent = availability.trust.reason;
        trustAvailability.hidden = availability.trust.available;
        gateIdentityList.replaceChildren();
        officeIdentityList.replaceChildren();
        if (model.status === 'available' && Array.isArray(model.attachments)) {
            officeInspectionStatus.textContent = model.attachments.length
                ? 'These Office identities and public keys are stored by the active Desk Runtime Owner. They do not prove a live channel.'
                : 'No Office identities are attached to this Desk.';
            for (const item of model.attachments) {
                const row = document.createElement('li'), identity = document.createElement('p'), key = document.createElement('details'),
                    summary = document.createElement('summary'), publicKey = document.createElement('pre'), remove = document.createElement('button');
                identity.textContent = `Office ${item.office} · origin ${item.origin || 'not recorded by Desk'} · Desk route ${item.desk || 'unavailable'} · ${item.label || 'Unnamed Office'}`;
                summary.textContent = 'Inspect Office public key';
                publicKey.textContent = JSON.stringify(item.publicKey, null, 2);
                key.append(summary, publicKey);
                remove.type = 'button'; remove.textContent = 'Revoke Office attachment';
                remove.disabled = !availability.policy.available || typeof capabilities.removeOfficeAttachment !== 'function';
                remove.addEventListener('click', async() => {
                    remove.disabled = true;
                    officeInspectionStatus.textContent = `Revoking Office ${item.office} from this Desk…`;
                    try {
                        const result = await capabilities.removeOfficeAttachment({office:item.office,relationshipRevision:item.relationshipRevision,
                            origin:item.origin,publicJwk:item.publicKey});
                        officeInspectionStatus.textContent = result.status === 'removed'
                            ? 'Office attachment was revoked locally.' : 'Office attachment revocation was cancelled.';
                        renderSettings();
                    } catch (error) {
                        remove.disabled = false;
                        officeInspectionStatus.textContent = `Office attachment could not be revoked: ${error instanceof Error ? error.message : String(error)}`;
                        appendTroubleshooting(officeInspectionStatus);
                    }
                });
                row.append(identity, key, remove); officeIdentityList.append(row);
            }
        } else {
            officeInspectionStatus.textContent = 'Office identity inspection is unavailable because the Desk Runtime could not be reached.';
            appendTroubleshooting(officeInspectionStatus);
        }
        if(model.status==='available'&&Array.isArray(model.trustedGates)) {
            gateInspectionStatus.textContent=model.trustedGates.length?'These Gate public identities are stored by the active Desk Runtime Owner.':'No trusted Gate identities are stored in this Desk installation.';
            for(const item of model.trustedGates) {
                const row=document.createElement('li'),identity=document.createElement('p'),key=document.createElement('details'),summary=document.createElement('summary'),publicKey=document.createElement('pre'),remove=document.createElement('button');
                identity.textContent=`${item.origin} · fingerprint ${item.fingerprint}`;
                summary.textContent='Inspect public key';publicKey.textContent=JSON.stringify(item.publicKey,null,2);key.append(summary,publicKey);
                remove.type='button';remove.textContent='Remove Gate trust';remove.disabled=!availability.trust.available;
                remove.addEventListener('click',async()=>{
                    remove.disabled=true;gateInspectionStatus.textContent=`Removing Gate ${item.id} from this Desk…`;
                    try {const result=await capabilities.removeGateTrust({gate:item.id});
                        gateInspectionStatus.textContent=result.status==='removed'?'Gate trust was removed locally.':'Gate trust removal was cancelled.';
                        renderSettings();
                    } catch(error) {
                        remove.disabled=false;
                        gateInspectionStatus.textContent=`Gate trust could not be removed: ${error instanceof Error?error.message:String(error)}`;
                        appendTroubleshooting(gateInspectionStatus);
                    }
                });
                row.append(identity,key,remove);gateIdentityList.append(row);
            }
        } else {
            gateInspectionStatus.textContent='Gate identity inspection is unavailable because the Desk Runtime could not be reached.';
            appendTroubleshooting(gateInspectionStatus);
        }
        pdeResetButton.disabled = !availability.trust.available;
        if (!availability.trust.available) pdeResetStatus.textContent = availability.trust.reason;
        if (availability.policy.available) {
            policyNotice.textContent = '';
            if (!policyEditor) {
                try {
                    policyEditor = capabilities.mountPolicyEditor({container:policyEditorContainer, document, operationGroups:{
                        get_me:'read', get_peer:'read', find_peers:'read', list_dialogs:'read', list_messages:'read', get_messages:'read', search_messages:'read',
                        send_text:'write', edit_message:'write', forward_messages:'write', mark_read:'write',
                    }, operationEffects:{
                        send_text:'sends a Telegram message', edit_message:'changes a Telegram message', forward_messages:'forwards text messages', mark_read:'marks history as read',
                    }, operationNotes:{
                        get_me:'Reads the connected Telegram account identity.',
                        get_peer:'Can reveal a peer available to this Telegram account.',
                        find_peers:'Can reveal contacts or public peers available to this Telegram account.',
                        list_dialogs:'Can expose the connected account’s dialog names and recent text previews.',
                        list_messages:'Can expose message history available to this Telegram account; it does not mark messages read.',
                        get_messages:'Can expose requested messages available to this Telegram account.',
                        search_messages:'Can expose matching messages available to this Telegram account; search coverage is not exhaustive.',
                        send_text:'Effect: sends a Telegram message to the selected peer.',
                        edit_message:'Effect: changes the selected Telegram message when the account is allowed to edit it.',
                        forward_messages:'Effect: forwards selected text-only messages to another peer.',
                        mark_read:'Effect: marks the selected peer history as read through the chosen message.',
                    }});
                    void policyEditor.ready.catch(() => {
                        policyNotice.textContent = 'Access Policy records could not be read from the Desk Runtime.';
                        appendTroubleshooting(policyNotice);
                    });
                    moveRareControls();
                } catch {
                    policyNotice.textContent = 'Access Policy administration is unavailable because the Desk Runtime could not be reached.';
                    appendTroubleshooting(policyNotice);
                }
            } else {
                void policyEditor.refresh().catch(() => {
                    policyNotice.textContent = 'Access Policy records could not be refreshed from the Desk Runtime.';
                    appendTroubleshooting(policyNotice);
                });
                moveRareControls();
            }
        } else {
            policyNotice.textContent = model.status === 'another-runtime-owner'
                ? 'Access Policy administration is unavailable because the Desk Runtime could not be reached.'
                : model.status === 'initialization-failed'
                    ? 'Desk initialization failed; Access Policies are unavailable.'
                    : model.status === 'initializing'
                        ? 'Access Policies will be available after Desk Runtime initialization completes.'
                        : 'Access Policies are unavailable because the Desk Runtime could not be reached.';
            appendTroubleshooting(policyNotice);
            if (policyEditor) void policyEditor.refresh();
        }
        policiesHeading.hidden = Boolean(policyEditor);
        if (model.status !== 'available') {
            const message = model.status === 'initializing' ? 'Telegram is initializing. Local settings and relationships are not available yet.'
                : model.status === 'another-runtime-owner' ? 'Another document owns the Desk Runtime. This document cannot inspect or administer its state.'
                    : model.status === 'initialization-failed' ? 'Telegram could not initialize. Local settings and relationships are unavailable.'
                        : 'Local settings and relationships are unavailable. Refresh to try again.';
            resourceState.textContent = message;
            appendTroubleshooting(resourceState);
            connectionsText.textContent = message;
            installationDiagnostics.textContent = 'Public installation diagnostics are unavailable.';
            return;
        }
        resourceState.textContent = session.isReady()
            ? 'Telegram is ready.'
            : 'Telegram is not connected. Reconnect the saved account or enter credentials below.';
        const settingsStatus=resourceContainer.querySelector('[data-tg-settings-status]');
        if(settingsStatus) settingsStatus.textContent=resourceState.textContent;
        const attachments = document.createElement('p');
        attachments.textContent = model.attachments.length
            ? `Office attachment records saved locally: ${model.attachments.length}. ${model.attachments.map(item => `${item.label || 'Unnamed Office'} (${item.desk || 'Desk route unavailable'})`).join(', ')}. Saved records do not prove current connectivity.`
            : 'No Office attachment records are saved locally.';
        const gates = document.createElement('p');
        gates.textContent = model.trustedGates.length
            ? `${model.trustedGates.length} Gate trust records saved locally. This does not prove current Gate connectivity.`
            : 'No trusted Gate records are saved locally.';
        const live = document.createElement('p');
        live.textContent = 'Live Office and Gate connectivity is not available in this local summary.';
        connectionsText.replaceChildren(attachments, gates, live);
        installationDiagnostics.textContent = JSON.stringify({installation:model.installation, source:model.source,
            observedAt:model.observedAt}, null, 2);
    }
    connectionsRefresh.addEventListener('click', renderSettings);

    function renderConnect() {
        let model;
        try {model = capabilities.readLocalInstallation();}
        catch {model = {status:'unavailable'};}
        connectStatus.textContent = model.status === 'initializing' ? 'Telegram is initializing in this document.'
            : model.status === 'initialization-failed' ? 'Telegram could not initialize. Reload the page or retry after checking the Runtime Owner.'
                : model.status === 'another-runtime-owner' ? 'Another document owns the Desk Runtime. This page cannot inspect its local state; return to that document to review its information.'
                    : model.status === 'unavailable' ? 'The local Desk summary is unavailable. Retry to read it again.'
                        : 'Telegram is available in this Desk Runtime Owner. This describes local state only; live connectivity is unavailable here.';
        if (model.status !== 'available') appendTroubleshooting(connectStatus);
        localContent.replaceChildren();
        if (model.status === 'available') {
            const officeInfo = document.createElement('p');
            officeInfo.textContent = model.attachments.length
                ? `Office attachment records saved locally: ${model.attachments.length}. These records do not confirm a current connection.`
                : 'No Office attachment records are saved locally.';
            if (model.attachments.length) {
                const list = document.createElement('ul');
                for (const item of model.attachments) {
                    const entry = document.createElement('li');
                    entry.textContent = `${item.label || 'Unnamed Office'} — Desk route: ${item.desk || 'unavailable'}`;
                    list.append(entry);
                }
                localContent.append(officeInfo, list);
            } else localContent.append(officeInfo);

            const gateInfo = document.createElement('p');
            gateInfo.textContent = model.trustedGates.length
                ? `${model.trustedGates.length} Gate trust record${model.trustedGates.length === 1 ? '' : 's'} saved locally. This does not confirm current Gate connectivity.`
                : 'No Gate trust records are saved locally.';
            const policyInfo = document.createElement('p');
            policyInfo.textContent = `Local Policy configuration: ${model.policies.activeEntries} current record${model.policies.activeEntries === 1 ? '' : 's'}, ${model.policies.removedEntries} removed record${model.policies.removedEntries === 1 ? '' : 's'}, and ${model.policies.configuredOperationAssignments} configured Operation assignment${model.policies.configuredOperationAssignments === 1 ? '' : 's'}. This is not evidence of Consumer Access.`;
            const observations = document.createElement('p');
            observations.textContent = 'Live Office and Gate connectivity, Sessions, Consumer Access and Invocation observations are unavailable in this view.';
            localContent.append(gateInfo, policyInfo, observations);
            technicalContent.textContent = JSON.stringify({installation:model.installation,
                attachments:model.attachments, trustedGates:model.trustedGates, policies:model.policies,
                source:model.source, observedAt:model.observedAt}, null, 2);
        } else {
            const limitation = document.createElement('p');
            limitation.textContent = model.status === 'another-runtime-owner'
                ? 'This document cannot read the Runtime Owner’s attachment, Gate trust or Policy records.'
                : 'Office attachment records, Gate trust records and local Policy information are unavailable.';
            localContent.append(limitation);
            technicalContent.textContent = 'No local technical details are available.';
        }
    }
    localRefresh.addEventListener('click', renderConnect);

    function renderDashboard() {
        let model;
        try {model = capabilities.readLocalInstallation();}
        catch {model = {status:'unavailable'};}
        dashboardStatus.replaceChildren();
        dashboardSections.replaceChildren();
        nextContent.replaceChildren();
        const stateHeading = document.createElement('h3');
        stateHeading.textContent = 'Installation status';
        const stateText = document.createElement('p');
        let available = false;
        if (model.status === 'initializing') stateText.textContent = 'Telegram is initializing in this document. Local information is loading.';
        else if (model.status === 'initialization-failed') stateText.textContent = 'Telegram could not initialize. Reload the page or check the Runtime Owner.';
        else if (model.status === 'another-runtime-owner') stateText.textContent = 'Another document owns the Desk Runtime. This page cannot inspect its local state.';
        else if (model.status === 'unavailable') stateText.textContent = 'The local Desk summary is unavailable.';
        else { available = true; stateText.textContent = 'Telegram is available in this Desk Runtime Owner. This confirms local readiness only, not a live Office or Gate connection.'; }
        dashboardStatus.append(stateHeading, stateText);
        if (!available) appendTroubleshooting(dashboardStatus);

        const card = (headingText, ...children) => {
            const section = document.createElement('section');
            section.className = 'telegram-dashboard-card';
            const heading = document.createElement('h3'); heading.textContent = headingText; section.append(heading, ...children); return section;
        };
        const settingsLink = document.createElement('a'); settingsLink.href = '/pde/settings';
        settingsLink.dataset.deskRoute = '/pde/settings'; settingsLink.textContent = 'Open Telegram Settings';
        if (available) {
            const capability = document.createElement('p');
            capability.textContent = 'Telegram access is controlled by Gate authorization and Access Policies. Review Settings to select Operations.';
            const capabilityCard = card('What Telegram can do', capability, settingsLink);

            const relationships = document.createElement('div');
            const officeLine = document.createElement('p');
            officeLine.textContent = model.attachments.length
                ? `Office attachments saved locally: ${model.attachments.map(item => `${item.label} (${item.desk})`).join(', ')}. Saved records do not confirm a current connection.`
                : 'No Office attachment is saved locally. To connect Telegram, add this Desk in PDE Office.';
            const gateLine = document.createElement('p');
            gateLine.textContent = model.trustedGates.length
                ? `${model.trustedGates.length} trusted Gate record${model.trustedGates.length === 1 ? '' : 's'} saved locally. This does not confirm Gate connectivity.`
                : 'No trusted Gate is saved locally.';
            const policyLine = document.createElement('p');
            policyLine.textContent = `Local authorization configuration: ${model.policies.activeEntries} current record${model.policies.activeEntries === 1 ? '' : 's'}, ${model.policies.removedEntries} removed record${model.policies.removedEntries === 1 ? '' : 's'}, ${model.policies.configuredOperationAssignments} configured Operation assignment${model.policies.configuredOperationAssignments === 1 ? '' : 's'}. These records do not establish Consumer Access or a live Session.`;
            relationships.append(officeLine, gateLine, policyLine);
            const relationshipCard = card('Known locally', relationships);

            dashboardSections.append(capabilityCard, relationshipCard);

            const diagnostics = document.createElement('details');
            const summary = document.createElement('summary'); summary.textContent = 'Technical diagnostics';
            const diagnosticText = document.createElement('pre');
            diagnosticText.textContent = JSON.stringify({installation:model.installation,
                attachments:model.attachments, trustedGates:model.trustedGates,
                source:model.source, observedAt:model.observedAt}, null, 2);
            diagnostics.append(summary, diagnosticText);
            dashboardSections.append(diagnostics);
            const connectLink = document.createElement('a');
            connectLink.href = '/pde/connect';
            connectLink.dataset.deskRoute = '/pde/connect';
            connectLink.textContent = 'Open Connect';
            if (model.attachments.length) {
                nextContent.textContent = 'An Office attachment is saved locally. Review Gate Trust and Consumer Access in Connect. These are separate prerequisites; their current readiness is unknown. ';
            } else {
                nextContent.textContent = 'Start setup in Connect. ';
            }
            nextContent.append(connectLink);
        } else {
            const unavailable = document.createElement('p');
            unavailable.textContent = 'Desk relationships, local Policies, and the Operation Catalog cannot be read in this state.';
            dashboardSections.append(card('Local information', unavailable));
            if (model.status === 'another-runtime-owner') nextContent.textContent = 'Return to the document that owns the Desk Runtime to inspect its Dashboard.';
            else if (model.status === 'initializing') nextContent.textContent = 'Local information is loading. Wait for initialization to finish.';
            else if (model.status === 'unavailable') nextContent.textContent = 'The local summary is unavailable. Use Refresh local information to try reading it again.';
            else nextContent.textContent = 'Initialization failed. Reload Telegram to retry. The public About page remains available.';
        }
    }
    refresh.addEventListener('click', renderDashboard);

    function renderMonitor() {
        let model;
        try {model = capabilities.readLocalInstallation();}
        catch {model = {status:'unavailable'};}
        monitorStatus.replaceChildren();
        monitorSections.replaceChildren();
        const card = (headingText, ...children) => {
            const section = document.createElement('section');
            section.className = 'telegram-monitor-card';
            const heading = document.createElement('h3');
            heading.textContent = headingText;
            section.append(heading, ...children);
            return section;
        };
        const runtime = document.createElement('p');
        const runtimeStates = {
            initializing:'Telegram is initializing in this document.',
            available:'Telegram is available in this Runtime Owner document. This confirms local readiness only; it does not prove an active Office or Gate connection.',
            'initialization-failed':'Telegram initialization failed. Reload this page to retry; a second Runtime was not started.',
            'another-runtime-owner':'Another document owns the Desk Runtime. This document cannot inspect that owner’s local state; return to it to review Monitor information.',
            unavailable:'The local summary is unavailable. Refresh to try reading it again.'};
        runtime.textContent = runtimeStates[model.status] ?? 'The local summary status is unavailable.';
        monitorStatus.append(runtime);
        if (model.source) {
            const source = document.createElement('p');
            source.textContent = `Summary source: ${model.source}.`;
            monitorStatus.append(source);
        }
        if (model.observedAt) {
            const observedAt = document.createElement('p');
            observedAt.textContent = `Local summary read at: ${model.observedAt}. This is not the time a relationship was created or an Operation was executed.`;
            monitorStatus.append(observedAt);
        }
        if (model.status !== 'available') {
            const limitation = document.createElement('p');
            limitation.textContent = model.status === 'another-runtime-owner'
                ? 'Saved Office attachments, trusted Gates, local Policies and supported Operations are not available in this document.'
                : 'Saved relationships, local Policy configuration and supported Operations are unavailable until a local summary can be read.';
            monitorSections.append(card('Local information', limitation));
            appendTroubleshooting(monitorStatus);
            return;
        }

        const relationships = document.createElement('div');
        const office = document.createElement('p');
        office.textContent = model.attachments.length
            ? `${model.attachments.length} Office attachment record${model.attachments.length === 1 ? '' : 's'} saved locally. ${model.attachments.map(item => `${item.label || 'Unnamed Office'} (${item.desk || 'Desk route unavailable'})`).join(', ')}. Saved records do not prove a current connection.`
            : 'No Office attachment records are saved locally.';
        const gates = document.createElement('p');
        gates.textContent = model.trustedGates.length
            ? `${model.trustedGates.length} trusted Gate record${model.trustedGates.length === 1 ? '' : 's'} saved locally. These records do not prove a current connection.`
            : 'No trusted Gate records are saved locally.';
        const policies = document.createElement('p');
        policies.textContent = `Local Policy configuration: ${model.policies.activeEntries} current record${model.policies.activeEntries === 1 ? '' : 's'}, ${model.policies.removedEntries} removed record${model.policies.removedEntries === 1 ? '' : 's'}, and ${model.policies.configuredOperationAssignments} configured Operation assignment${model.policies.configuredOperationAssignments === 1 ? '' : 's'}. This does not prove Consumer authorization.`;
        relationships.append(office, gates, policies);

        const operations = document.createElement('ul');
        for (const operation of model.operations ?? []) {
            const item = document.createElement('li');
            item.textContent = `${operation.code}: ${operation.description}`;
            operations.append(item);
        }
        if (!operations.children.length) {
            const empty = document.createElement('li');
            empty.textContent = 'The Operation Catalog is unavailable.';
            operations.append(empty);
        }
        const catalogExplanation = document.createElement('p');
        catalogExplanation.textContent = 'Application support does not mean an AI Consumer is authorized to use an Operation.';

        const observations = document.createElement('div');
        const observationLabels = [
            ['sessions', 'Live Sessions'],
            ['consumerAccess', 'Consumer Access'],
            ['invocations', 'Invocation history'],
        ];
        for (const [key, label] of observationLabels) {
            const line = document.createElement('p');
            const availability = model.observations?.[key];
            line.textContent = availability === 'unavailable'
                ? `${label}: unavailable; no supported observations are exposed to this Monitor.`
                : availability ? `${label}: ${availability}.`
                    : `${label}: availability was not reported by the local summary.`;
            observations.append(line);
        }
        const historyNote = document.createElement('p');
        historyNote.textContent = 'No recorded observation does not establish that no Operation executed. No execution controls are available here.';
        observations.append(historyNote);

        monitorSections.append(card('Locally known relationships and Policy configuration', relationships),
            card('Supported Operations', operations, catalogExplanation), card('Execution observations', observations));

        const diagnostics = document.createElement('details');
        diagnostics.className = 'telegram-monitor-diagnostics';
        const summary = document.createElement('summary');
        summary.textContent = 'Public installation diagnostics';
        const installation = document.createElement('pre');
        installation.textContent = JSON.stringify({installation:model.installation, source:model.source,
            observedAt:model.observedAt}, null, 2);
        diagnostics.append(summary, installation);
        monitorSections.append(diagnostics);
    }
    monitorRefresh.addEventListener('click', renderMonitor);
    const about = document.createElement('section');
    about.className = 'telegram-about';
    const heading = document.createElement('h2');
    heading.textContent = 'Telegram access under your control';
    const description = document.createElement('p');
    description.textContent = 'Telegram Desk is an independently installable Browser Desk for Telegram. It remains administrable while Telegram is disconnected.';
    const operationHeading = document.createElement('h3');
    operationHeading.textContent = 'Telegram Operations';
    const operation = document.createElement('p');
    operation.textContent = 'This Desk currently provides eleven Telegram Operations. Their availability is controlled by Gate authorization and Desk Policy.';
    const navigationHeading = document.createElement('h3');
    navigationHeading.textContent = 'Open a page';
    const dashboardLink = document.createElement('a');
    dashboardLink.href = '/pde/dashboard';
    dashboardLink.dataset.deskRoute = '/pde/dashboard';
    dashboardLink.textContent = 'Open Dashboard';
    const gettingStartedLink = document.createElement('a');
    gettingStartedLink.href = '/help/getting-started';
    gettingStartedLink.textContent = 'Read Getting started';
    const connectLink = document.createElement('a');
    connectLink.href = '/pde/connect';
    connectLink.dataset.deskRoute = '/pde/connect';
    connectLink.textContent = 'Open Connect';
    const settingsLink = document.createElement('a');
    settingsLink.href = '/pde/settings';
    settingsLink.dataset.deskRoute = '/pde/settings';
    settingsLink.textContent = 'Open Settings';
    const learn = document.createElement('p');
    const learnLink = document.createElement('a');
    learnLink.href = 'https://pde.network/';
    learnLink.textContent = 'Learn more about PDE';
    learn.append(learnLink);
    about.append(heading, description, operationHeading, operation, navigationHeading, dashboardLink, connectLink, settingsLink,
        gettingStartedLink, learn);

    content.append(about, dashboardPage, connectPage, settingsPage, monitorPage);
    container.replaceChildren(header, nav, content);
    const moveRareControls = () => {
        const consumerAdministration = policyEditorContainer.querySelector('.pde-policy-administration');
        if (consumerAdministration && consumerAdministration.parentElement !== advanced) advanced.append(consumerAdministration);
        const telegramDataRemoval = [...setupRoot.querySelectorAll('details')].find(item => item.textContent?.includes('Remove Telegram data from this browser'));
        if (telegramDataRemoval && telegramDataRemoval.parentElement !== advanced) advanced.append(telegramDataRemoval);
    };
    startup('setup: mounting');
    void createSetup({root:setupRoot,container:{get:async token=>{
        if (token==='Pde_Desk_Telegram_Session$') return session;
        throw new Error('Unavailable Resource dependency');
    }}}).then(() => {moveRareControls(); startup('setup: initialized');}).catch(error => {
        const summary = safeErrorSummary(error);
        startup('setup: initialization_failed', {category: summary.code, errorClass: summary.errorClass}, 'error');
        connectStatus.textContent='Telegram setup is unavailable in this browser context.';
        appendTroubleshooting(connectStatus);
    });

    const mounted = {render({route}) {
        for (const link of nav.querySelectorAll('a[data-desk-route]')) {
            if (link.dataset.deskRoute === route) link.setAttribute('aria-current', 'page');
            else link.removeAttribute('aria-current');
        }
        about.hidden = route !== '/pde/about';
        dashboardPage.hidden = route !== '/pde/dashboard';
        connectPage.hidden = route !== '/pde/connect';
        settingsPage.hidden = route !== '/pde/settings';
        monitorPage.hidden = route !== '/pde/monitor';
        if (route === '/pde/dashboard') renderDashboard();
        if (route === '/pde/connect') renderConnect();
        if (route === '/pde/settings') {
            if (!resourceSettingsMounted) resourceSettingsMounted = capabilities.mountResourceSettings({container:resourceContainer, document}) === 'mounted';
            renderSettings();
        }
        if (route === '/pde/monitor') renderMonitor();
    }, refreshDashboard() {renderDashboard(); renderConnect(); renderSettings(); renderMonitor();}, settingsReady() {renderSettings();},
    presentationChanged() {renderSettings();}};
    mounted.render({route:initialRoute});
    ready();
    return mounted;
}, settings({container, document}) {
    const section=document.createElement('section');
    const heading=document.createElement('h3'); heading.textContent='Telegram Resource status';
    const text=document.createElement('p'); text.setAttribute('role','status'); text.dataset.tgSettingsStatus='';
    text.textContent=session.isReady()?'Telegram is connected in this browser storage context.':'Telegram is disconnected.';
    section.append(heading,text); container.append(section);
}};
