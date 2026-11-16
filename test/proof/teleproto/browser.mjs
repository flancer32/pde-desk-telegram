import {Logger, TelegramClient, sessions} from 'teleproto';

const values = new Map();
Object.defineProperty(globalThis, 'localStorage', {value: {
    get length() { return values.size; },
    key: index => [...values.keys()][index] ?? null,
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, String(value)),
    removeItem: key => values.delete(key),
}});

const session = new sessions.StoreSession('isolated-proof');
session.setDC(2, 'stub.invalid', 443);
const silentLogger = new Logger(/** @type {import('teleproto/extensions/Logger').LogLevel} */ ('none'));
const client = new TelegramClient(session, 1, 'stub-api-hash', {baseLogger: silentLogger});
document.querySelector('#result').textContent = client instanceof TelegramClient && values.size > 0
    ? 'PASS browser import, fake persistent storage, crypto initialization and client construction'
    : 'FAIL browser client construction';
