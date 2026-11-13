// @ts-check

const METHODS = /** @type {Record<string, string>} */ ({
    app: 'Telegram application',
    sms: 'SMS',
    call: 'phone call',
    flash_call: 'flash call',
    missed_call: 'missed call',
    email: 'email',
    fragment: 'Fragment SMS',
    firebase: 'Firebase SMS',
    sms_word: 'SMS containing a word',
    sms_phrase: 'SMS containing a phrase',
});

/** @param {{type: string, nextType: string, beginning?: string}} challenge */
export function deliveryDescription(challenge) {
    const method = METHODS[challenge.type] ?? 'an unsupported Telegram delivery method';
    const next = METHODS[challenge.nextType];
    const beginning = challenge.beginning ? ` Message starts with “${challenge.beginning.slice(0, 32)}”.` : '';
    const nextText = next ? ` Next available method: ${next}.`
        : challenge.nextType === 'none' ? ' Telegram did not report another delivery method.' : '';
    return `Telegram accepted a code request for ${method}; delivery is not confirmed.${beginning}${nextText}`;
}

/** @param {string} type */
export function isSupportedDeliveryType(type) {
    return Object.hasOwn(METHODS, type);
}

/** @param {{deadline: number | null, now: number}} options */
export function countdownSeconds({deadline, now}) {
    return Math.max(0, Math.ceil(((deadline ?? now) - now) / 1000));
}

/** @param {{remaining: number, rateRemaining: number, nextAvailable: boolean, callbackAvailable: boolean, working: boolean}} state */
export function resendAvailability(state) {
    return !state.working && state.remaining === 0 && state.rateRemaining === 0 && state.nextAvailable && state.callbackAvailable;
}
