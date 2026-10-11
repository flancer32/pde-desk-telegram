import test from 'node:test';
import assert from 'node:assert/strict';
import {authorize, errorMessage} from '../../web/authorization.mjs';

function view() {
    const steps = [], statuses = [];
    return {steps, statuses, ask: async step => { steps.push(step); return ''; }, status: value => statuses.push(value), feedback: value => statuses.push(value), connected(user) { this.user = user; }};
}
test('phone/code/2FA callbacks lead to explicit getMe and identity rendering', async () => {
    const ui = view();
    const user = {id: 1};
    const client = {
        async start(params) {
            await params.phone(); await params.codeSentCallback({type: 'app'}); await params.code();
            await params.invalidCodeCallback('code'); await params.code();
            await params.password(); await params.invalidCodeCallback('password'); await params.password();
        },
        async getMe() { return user; },
    };
    await authorize(client, {phone: ''}, ui);
    assert.deepEqual(ui.steps, ['phone', 'code', 'code', 'password', 'password']);
    assert.equal(ui.user, user);
    assert.ok(ui.statuses.some(value => value.includes('Incorrect password')));
});
test('existing session retrieves current user without asking for any inputs', async () => {
    const ui = view();
    await authorize({start: async () => {}, getMe: async () => ({id: 1})}, {phone: ''}, ui);
    assert.deepEqual(ui.steps, []);
    assert.equal(ui.user.id, 1);
});
test('configured phone is delivered only to the phone callback', async () => {
    let defaultAvailable = false;
    const ui = view();
    ui.ask = async (step, initial) => { defaultAvailable = step === 'phone' && initial === 'configured-phone-marker'; return ''; };
    await authorize({start: async params => { await params.phone(); }, getMe: async () => ({id: 1})}, {phone: 'configured-phone-marker'}, ui);
    assert.equal(defaultAvailable, true);
});
test('errors are sanitized and transport failures propagate to UI boundary', async () => {
    const marker = 'private-error-payload';
    assert.equal(errorMessage(new Error(marker)).includes(marker), false);
    assert.equal(errorMessage({text: marker}).includes(marker), false);
    assert.match(errorMessage({text: 'FLOOD_WAIT_30'}), /rate limit/);
    await assert.rejects(authorize({start: async () => { throw new Error(marker); }, getMe: async () => {}}, {phone: ''}, view()));
});

test('email setup challenge is explicit rather than requesting a misleading code', async () => {
    const ui = view();
    await assert.rejects(authorize({start: async params => params.codeSentCallback({type: 'email_required'}), getMe: async () => {}}, {phone: ''}, ui), error => /email login setup/.test(errorMessage(error)));
    assert.deepEqual(ui.steps, []);
});
