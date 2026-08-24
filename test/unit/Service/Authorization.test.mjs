import assert from 'node:assert/strict';
import {randomBytes} from 'node:crypto';
import test from 'node:test';
import Authorization from '../../../src/Service/Authorization.mjs';

function create() {
    const acceptedPassword = randomBytes(18).toString('base64url');
    const states = [];
    const adapter = {
        async startQrAuthorization({onState}) { this.onState = onState; },
        async submitAuthorizationPassword(value) { this.password = value; return {accepted: value === acceptedPassword}; },
        cancelAuthorization() { this.cancelled = true; },
    };
    const qrEncoder = {async toBuffer(value) { this.value = value; return Buffer.from('png'); }};
    const logger = {forSource: () => ({info(message, data) { states.push({message, data}); }})};
    const service = Authorization({
        adapter: /** @type {Pde_Desk_Telegram_Adapter_Tdlib} */ (/** @type {unknown} */ (adapter)),
        qrEncoder,
        config: /** @type {Pde_Desk_Telegram_Config} */ (/** @type {unknown} */ ({authorizationTtlSeconds: 10})),
        logger: /** @type {TeqFw_Log_Provider} */ (/** @type {unknown} */ (logger)),
    });
    return {service, adapter, qrEncoder, states, acceptedPassword};
}

test('publishes safe snapshots and monotonic QR revisions without exposing the QR link', async () => {
    const {service, adapter, qrEncoder} = create();
    const snapshots = [];
    await service.start('owner-key');
    const unsubscribe = service.subscribe('owner-key', (value) => snapshots.push(value));
    const firstLink = 'tg://login?token=' + randomBytes(18).toString('base64url');
    const secondLink = 'tg://login?token=' + randomBytes(18).toString('base64url');
    await adapter.onState({state: 'qr_ready', link: firstLink});
    assert.deepEqual(snapshots.at(-1), {state: 'qr_ready', qrRevision: 1});
    assert.equal(JSON.stringify(snapshots).includes('private-token'), false);
    const image = await service.qr('owner-key');
    assert.deepEqual(image, Buffer.from('png'));
    assert.equal(qrEncoder.value, firstLink);
    await adapter.onState({state: 'qr_ready', link: secondLink});
    assert.equal(/** @type {any} */ (snapshots.at(-1)).qrRevision, 2);
    unsubscribe();
    service.cancel('owner-key');
});

test('accepts one password request only while TDLib waits for password and returns no password', async () => {
    const {service, adapter, acceptedPassword} = create();
    await service.start('owner-key');
    await adapter.onState({state: 'password_required'});
    const rejected = await service.submitPassword('owner-key', randomBytes(18).toString('base64url'));
    assert.deepEqual(rejected, {accepted: false, error: {code: 'TELEGRAM_AUTHORIZATION_FAILED'}});
    const accepted = await service.submitPassword('owner-key', acceptedPassword);
    assert.deepEqual(accepted, {accepted: true});
    assert.equal(adapter.password, acceptedPassword);
    assert.equal(JSON.stringify(service.get('owner-key')).includes(acceptedPassword), false);
    service.cancel('owner-key');
});

test('replaces a prior owner flow and clears the secret on terminal ready', async () => {
    const {service, adapter} = create();
    await service.start('first-owner');
    await adapter.onState({state: 'qr_ready', link: 'tg://login?token=' + randomBytes(18).toString('base64url')});
    await service.start('second-owner');
    assert.equal(/** @type {any} */ (service.get('first-owner')).state, 'idle');
    await adapter.onState({state: 'ready', identity: {userId: '42', firstName: 'Ada', phoneNumber: '+1'}});
    assert.deepEqual(service.get('second-owner'), {state: 'ready', qrRevision: 0, identity: {userId: '42', firstName: 'Ada'}});
    assert.equal(JSON.stringify(service.get('second-owner')).includes('+1'), false);
    service.cancel('second-owner');
});
