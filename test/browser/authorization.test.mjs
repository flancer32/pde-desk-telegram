import test from 'node:test';
import assert from 'node:assert/strict';
import {errorMessage} from '../../web/app/authorization.mjs';
import {authorize} from '../helpers/telegram-app.mjs';
import {countdownSeconds, deliveryDescription, isSupportedDeliveryType, resendAvailability} from '../../web/app/CodeDelivery.mjs';

function view(answers = {}) {
    const steps = [], statuses = [], feedbacks = [], challenges = [];
    return /** @type {any} */ ({
        steps, statuses, feedbacks, challenges,
        ask: async step => { steps.push(step); return answers[step]?.shift?.() ?? ''; },
        status: value => statuses.push(value),
        feedback: value => feedbacks.push(value),
        codeChallenge: (metadata, resend, requestNew) => {challenges.push({metadata, resend, requestNew});},
        connected(user) { this.user = user; },
    });
}

function choosePhone(ui) {
    let selected = false;
    ui.setMethodSwitch = callback => {if (callback && !selected) {selected = true; callback();}};
}

test('existing session is restored without prompting', async () => {
    const ui = view();
    const user = {id: 1, raw: {id: 1}};
    let notified;
    await authorize(/** @type {any} */ ({getMe: async () => user, notifyLoggedIn: async raw => {notified = raw;}}), {phone: ''}, ui);
    assert.deepEqual(ui.steps, []);
    assert.equal(ui.user, user);
    assert.equal(notified, user.raw);
});

test('QR login is the default, renders refreshed URLs locally, reports scanning, and avoids duplicate login notifications', async () => {
    const ui = view(), urls = [], expiries = [];
    const user = {id: 42};
    let scanned = 0, cleared = 0, notified = 0;
    ui.qrCode = (url, expires) => {urls.push(url); expiries.push(expires.getTime());};
    ui.qrScanned = () => {scanned++;}; ui.qrCleared = () => {cleared++;};
    const client = /** @type {any} */ ({
        async getMe() {throw {text: 'AUTH_KEY_UNREGISTERED'};},
        async signInQr(options) {
            assert.ok(options.abortSignal instanceof AbortSignal);
            assert.equal(typeof options.onQrScanned, 'function');
            options.onUrlUpdated('tg://login?token=secret-first', new Date(1000));
            options.onQrScanned();
            options.onUrlUpdated('tg://login?token=secret-refreshed', new Date(2000));
            return user;
        },
        async notifyLoggedIn() {notified++;},
    });
    await authorize(client, {phone: ''}, ui);
    assert.deepEqual(urls, ['tg://login?token=secret-first', 'tg://login?token=secret-refreshed']);
    assert.deepEqual(expiries, [1000, 2000]);
    assert.equal(scanned, 1); assert.equal(cleared, 1); assert.equal(notified, 0);
    assert.deepEqual(ui.steps, []); assert.equal(ui.user, user);
});

test('QR login uses the SDK private call path without intercepting it', async () => {
    const ui = view(), diagnostics = [], user = {id: 45};
    let calls = 0, originalCall;
    const internal = {
        async call(query) {calls++; assert.equal(query._, 'auth.exportLoginToken'); return {token: 'private-token'};},
    };
    originalCall = internal.call;
    const client = /** @type {any} */ ({
        _client: internal,
        async getMe() {throw {text: 'AUTH_KEY_UNREGISTERED'};},
        async signInQr(options) {
            const result = await this._client.call({_: 'auth.exportLoginToken'});
            options.onUrlUpdated(`tg://login?token=${result.token}`, new Date(3000));
            return user;
        },
    });
    ui.qrCode = url => {assert.equal(url, 'tg://login?token=private-token');};
    await authorize(client, {phone: ''}, ui, undefined, (stage, details) => diagnostics.push({stage, details}));
    assert.equal(internal.call, originalCall);
    assert.equal(calls, 1);
    assert.equal(ui.user, user);
    assert.ok(diagnostics.some(record => record.stage === 'auth: qr_token_issued'));
    assert.ok(!diagnostics.some(record => record.stage === 'auth: qr_phase_failed'));
});

test('QR failures emit bounded diagnostics and offer a retry after QR cleanup', async () => {
    const ui = view(), diagnostics = [];
    const failure = Object.assign(new RangeError('private transport details and login token'), {text: 'PRIVATE_ERROR'});
    const client = /** @type {any} */ ({
        async getMe() {throw {text: 'AUTH_KEY_UNREGISTERED'};},
        async signInQr() {throw failure;},
    });
    await assert.rejects(authorize(client, {phone: ''}, ui, undefined, (stage, details) => diagnostics.push({stage, details})));
    const failed = diagnostics.find(record => record.stage === 'auth: qr_failed');
    assert.deepEqual(failed?.details, {phase: 'qr_token_exchange', category: 'unknown', errorClass: 'RangeError'});
    assert.match(ui.feedbacks.at(-1), /Retry QR login or switch to phone login/);
    assert.doesNotMatch(ui.feedbacks.at(-1), /scan|current QR/i);
    assert.equal(JSON.stringify(diagnostics).includes('private transport details'), false);
    assert.equal(JSON.stringify(diagnostics).includes('login token'), false);
});

test('QR login retries 2FA through the same mtcute QR flow', async () => {
    const ui = view({password: [' wrong ', 'correct ']});
    const user = {id: 43};
    let checks = 0, submitted = '';
    const diagnostics = [];
    const client = /** @type {any} */ ({
        async getMe() {throw {text: 'AUTH_KEY_UNREGISTERED'};},
        async signInQr(options) {
            for (;;) {
                const password = await options.password();
                assert.equal(password, checks ? 'correct ' : ' wrong ');
                try {await this.checkPassword({password}); break;}
                catch (error) {if (error.text !== 'PASSWORD_HASH_INVALID') throw error; await options.invalidPasswordCallback();}
            }
            return user;
        },
        _client: {async call(query) {
            if (query._ === 'account.getPassword') return {_: 'account.password'};
            if (query._ === 'auth.checkPassword') {
                if (submitted !== 'correct ') throw {text: 'PASSWORD_HASH_INVALID'};
                return {_: 'auth.authorization'};
            }
            throw new Error('unexpected Telegram method');
        }},
        async checkPassword({password}) {checks++; submitted = password; await this._client.call({_: 'account.getPassword'}); return this._client.call({_: 'auth.checkPassword'});},
        async notifyLoggedIn() {checks++;},
    });
    ui.qrPassword = () => {};
    await authorize(client, {phone: ''}, ui, undefined, (stage, details) => diagnostics.push({stage, details}));
    assert.deepEqual(ui.steps, ['password', 'password']);
    assert.equal(checks, 2); assert.equal(ui.user, user);
    for (const stage of ['auth: qr_started', 'auth: qr_password_requested', 'auth: qr_password_submitted', 'auth: qr_password_rejected', 'auth: qr_completed', 'auth: authorized'])
        assert.ok(diagnostics.some(record => record.stage === stage), stage);
    assert.ok(!diagnostics.some(({stage}) => stage === 'auth: qr_phase_failed'));
    const output = JSON.stringify({diagnostics, steps: ui.steps, feedbacks: ui.feedbacks});
    for (const secret of [' wrong ', 'correct ', 'tg://login', 'token=']) assert.equal(output.includes(secret), false);
    assert.match(ui.feedbacks[0], /enter it again/);
});

test('QR token failures and rate limits remain distinct from password rejection', async () => {
    const cases = /** @type {Array<[{text: string}, RegExp]>} */ ([
        [{text: 'AUTH_TOKEN_EXPIRED'}, /QR authorization challenge expired/],
        [{text: 'FLOOD_WAIT_30'}, /rate limit reached.*30 seconds/],
    ]);
    for (const [failure, message] of cases) {
        const ui = view();
        const client = /** @type {any} */ ({
            async getMe() {throw {text: 'AUTH_KEY_UNREGISTERED'};},
            async signInQr() {throw failure;},
        });
        await assert.rejects(authorize(client, {phone: ''}, ui), error => message.test(errorMessage(error)));
        assert.ok(ui.feedbacks.some(text => message.test(text)));
        assert.ok(!ui.feedbacks.some(text => /password/i.test(text)));
        assert.ok(!ui.feedbacks.some(text => /scan .*QR|scan the current/i.test(text)));
        assert.ok(ui.feedbacks.some(text => /retry(?:ing)? QR login.*switch to phone login/i.test(text)));
    }
});

test('switching from QR to phone clears the QR and continues on the same client', async () => {
    const ui = view({phone: ['+491234567890'], code: ['12345']});
    const user = {id: 44};
    let switchMethod, sent = 0, cleared = 0;
    ui.setMethodSwitch = callback => {switchMethod = callback;};
    ui.qrCode = () => {};
    ui.qrCleared = () => {cleared++;};
    const client = /** @type {any} */ ({
        async getMe() {throw {text: 'AUTH_KEY_UNREGISTERED'};},
        async signInQr(options) {
            options.onUrlUpdated('tg://login?token=secret', new Date(Date.now() + 30000));
            switchMethod();
            if (options.abortSignal.aborted) throw options.abortSignal.reason;
        },
        async sendCode({phone}) {sent++; assert.equal(phone, '+491234567890'); return {type: 'sms', nextType: 'none', timeout: 0, phoneCodeHash: 'phone-hash'};},
        async signIn({phoneCodeHash}) {assert.equal(phoneCodeHash, 'phone-hash'); return user;},
    });
    await authorize(client, {phone: ''}, ui);
    assert.equal(sent, 1); assert.equal(cleared, 1); assert.equal(ui.user, user);
    assert.deepEqual(ui.steps, ['phone', 'code']);
});

test('delivery metadata and resend use the newest SentCode hash for sign in', async () => {
    const ui = view({phone: ['+491234567890'], code: ['12345']});
    choosePhone(ui);
    const hashes = [];
    const user = {id: 42};
    let resendOperation;
    const client = /** @type {any} */ ({
        async getMe() { throw {text: 'AUTH_KEY_UNREGISTERED'}; },
        async sendCode(params) { assert.equal(params.phone, '+491234567890'); return {type: 'app', nextType: 'sms', timeout: 30, phoneCodeHash: 'old-hash'}; },
        async resendCode(params) {
            assert.equal(params.phoneCodeHash, 'old-hash');
            return {type: 'sms', nextType: 'none', timeout: 45, phoneCodeHash: 'new-hash'};
        },
        async signIn(params) { hashes.push(params.phoneCodeHash); return user; },
        async checkPassword() { throw new Error('unexpected password prompt'); },
    });
    ui.codeChallenge = (metadata, resend) => {
        ui.challenges.push(metadata);
        if (metadata.type === 'app') resendOperation = resend();
    };
    const ask = ui.ask;
    ui.ask = async step => {
        if (step === 'code') await resendOperation;
        return ask(step);
    };

    await authorize(client, {phone: ''}, ui);
    assert.deepEqual(ui.challenges, [
        {type: 'app', nextType: 'sms', timeout: 30},
        {type: 'sms', nextType: 'none', timeout: 45},
    ]);
    assert.deepEqual(hashes, ['new-hash']);
    assert.equal(ui.user, user);
    assert.ok(ui.statuses.some(value => /delivery is not confirmed/.test(value)));
});

test('invalid and expired codes provide distinct feedback and retain the challenge', async () => {
    const ui = view({phone: ['+491234567890'], code: ['11111', '22222', '33333']});
    choosePhone(ui);
    const errors = ['PHONE_CODE_INVALID', 'PHONE_CODE_EXPIRED'];
    let signIns = 0;
    const client = /** @type {any} */ ({
        async getMe() { throw {text: 'AUTH_KEY_UNREGISTERED'}; },
        async sendCode() { return {type: 'sms', nextType: 'call', timeout: 0, phoneCodeHash: 'active-hash'}; },
        async resendCode() { throw new Error('unexpected resend'); },
        async signIn(params) {
            assert.equal(params.phoneCodeHash, 'active-hash');
            signIns++;
            if (errors.length) throw {text: errors.shift()};
            return {id: 7};
        },
        async checkPassword() { throw new Error('unexpected password prompt'); },
    });
    await authorize(client, {phone: ''}, ui);
    assert.equal(signIns, 3);
    assert.ok(ui.feedbacks.some(value => /incorrect/.test(value)));
    assert.ok(ui.feedbacks.some(value => /expired/.test(value)));
});

test('invalid challenge hash requires a user-requested fresh sendCode and replaces the hash', async () => {
    const ui = view({phone: ['+491234567890'], code: ['11111', '22222']});
    choosePhone(ui);
    let sends = 0, signs = 0, request;
    const client = /** @type {any} */ ({
        async getMe() { throw {text: 'AUTH_KEY_UNREGISTERED'}; },
        async sendCode() { sends++; return {type: 'sms', nextType: 'none', timeout: 0, phoneCodeHash: `hash-${sends}`}; },
        async resendCode() { throw new Error('unexpected resend'); },
        async signIn(params) {
            signs++;
            if (signs === 1) { assert.equal(params.phoneCodeHash, 'hash-1'); throw {text: 'PHONE_CODE_HASH_INVALID'}; }
            assert.equal(params.phoneCodeHash, 'hash-2');
            return {id: 9};
        },
        async checkPassword() { throw new Error('unexpected password prompt'); },
    });
    ui.codeChallenge = (metadata, _resend, requestNew) => {ui.challenges.push(metadata);};
    ui.codeInvalidated = callback => {request = callback;};
    const ask = ui.ask;
    ui.ask = async step => {
        if (step === 'code' && !request) return ask(step);
        if (step === 'code' && request) { await request(); request = null; }
        return ask(step);
    };
    await authorize(client, {phone: ''}, ui);
    assert.equal(sends, 2);
    assert.deepEqual(ui.challenges.map(({type}) => type), ['sms', 'sms']);
});

test('2FA remains available for existing and newly authorized sessions', async () => {
    const ui = view({password: ['secret', 'right']});
    let checks = 0;
    const user = {id: 11};
    const client = /** @type {any} */ ({
        async getMe() { throw {text: 'SESSION_PASSWORD_NEEDED'}; },
        async checkPassword({password}) { checks++; if (password === 'secret') throw {text: 'PASSWORD_HASH_INVALID'}; return user; },
    });
    await authorize(client, {phone: ''}, ui);
    assert.deepEqual(ui.steps, ['password', 'password']);
    assert.equal(checks, 2);
    assert.equal(ui.user, user);
});

test('unsupported email setup is explicit', async () => {
    const ui = view({phone: ['+491234567890']});
    choosePhone(ui);
    const client = /** @type {any} */ ({
        async getMe() { throw {text: 'AUTH_KEY_UNREGISTERED'}; },
        async sendCode() { return {type: 'email_required', nextType: 'none', timeout: 0, phoneCodeHash: 'email-hash'}; },
    });
    await assert.rejects(authorize(client, {phone: ''}, ui), error => /email login setup/.test(errorMessage(error)));
    assert.deepEqual(ui.steps, ['phone']);
});

test('unknown Telegram delivery types fail before asking for a code', async () => {
    const ui = view({phone: ['+491234567890']});
    choosePhone(ui);
    const client = /** @type {any} */ ({
        async getMe() { throw {text: 'AUTH_KEY_UNREGISTERED'}; },
        async sendCode() { return {type: 'new_method', nextType: 'none', timeout: 0, phoneCodeHash: 'private-hash'}; },
    });
    await assert.rejects(authorize(client, {phone: ''}, ui), error => /does not support/.test(errorMessage(error)));
    assert.deepEqual(ui.steps, ['phone']);
    assert.ok(ui.feedbacks.some(value => /No code entry was requested/.test(value)));
    assert.equal(isSupportedDeliveryType('sms'), true);
    assert.equal(isSupportedDeliveryType('new_method'), false);
});

test('rate limits are reported without retrying', async () => {
    const ui = view({phone: ['+491234567890'], code: ['11111']});
    choosePhone(ui);
    let resends = 0, rate = 0;
    const client = /** @type {any} */ ({
        async getMe() { throw {text: 'AUTH_KEY_UNREGISTERED'}; },
        async sendCode() { return {type: 'app', nextType: 'sms', timeout: 0, phoneCodeHash: 'hash'}; },
        async resendCode() { resends++; throw {text: 'FLOOD_WAIT_30'}; },
        async signIn() { return {id: 3}; },
    });
    ui.rateLimited = seconds => {rate = seconds;};
    ui.codeChallenge = (metadata, resend) => {if (metadata.type === 'app') void resend();};
    await authorize(client, {phone: ''}, ui);
    assert.equal(resends, 1);
    assert.equal(rate, 30);
    assert.ok(ui.feedbacks.some(value => /30 seconds/.test(value)));
});

test('error messages never expose raw errors or credentials', () => {
    const marker = 'private-phone-code-secret';
    assert.equal(errorMessage(new Error(marker)).includes(marker), false);
    assert.equal(errorMessage({text: marker}).includes(marker), false);
    assert.match(errorMessage({text: 'PHONE_CODE_INVALID'}), /incorrect/);
    assert.match(errorMessage({text: 'PHONE_CODE_EXPIRED'}), /expired/);
    assert.match(errorMessage({text: 'FLOOD_WAIT_30'}), /30 seconds/);
});

test('delivery descriptions cover common and unsupported methods without claiming delivery', () => {
    assert.match(deliveryDescription({type: 'app', nextType: 'sms'}), /Telegram application/);
    assert.match(deliveryDescription({type: 'sms', nextType: 'call'}), /SMS.*Next available method: phone call/s);
    assert.match(deliveryDescription({type: 'email', nextType: 'none'}), /email.*not confirmed.*did not report another/s);
    assert.match(deliveryDescription({type: 'other', nextType: 'none'}), /unsupported Telegram delivery method/);
    assert.match(deliveryDescription({type: 'sms_word', nextType: 'none', beginning: 'Start'}), /SMS containing a word.*starts with/);
});

test('resend control stays disabled through timeout and rate limit, and when nextType is absent', () => {
    const deadline = 5000;
    assert.equal(countdownSeconds({deadline, now: 1000}), 4);
    assert.equal(resendAvailability({remaining: 4, rateRemaining: 0, nextAvailable: true, callbackAvailable: true, working: false}), false);
    assert.equal(resendAvailability({remaining: 0, rateRemaining: 10, nextAvailable: true, callbackAvailable: true, working: false}), false);
    assert.equal(resendAvailability({remaining: 0, rateRemaining: 0, nextAvailable: false, callbackAvailable: true, working: false}), false);
    assert.equal(resendAvailability({remaining: 0, rateRemaining: 0, nextAvailable: true, callbackAvailable: true, working: true}), false);
    assert.equal(resendAvailability({remaining: 0, rateRemaining: 0, nextAvailable: true, callbackAvailable: true, working: false}), true);
});
