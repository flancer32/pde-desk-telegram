const ENDPOINT = '/api/v1/desk/telegram/delegations/messages-send';

export default function Factory() {
    class TelegramMessageDelegation extends HTMLElement {
        constructor() {
            super();
            this.attachShadow({mode: 'open'});
            this.configurationSession = undefined;
            this.csrfToken = undefined;
        }

        connectedCallback() { void this.load(); }

        async load() {
            this.shadowRoot.replaceChildren(style(), message('Loading Telegram chats…'));
            try {
                const session = await fetch('/api/v1/control/session', {credentials: 'same-origin', cache: 'no-store'});
                if (!session.ok) throw new Error('Person Session is unavailable.');
                this.csrfToken = (await session.json()).csrfToken;
                const response = await fetch(ENDPOINT + '?configurationSession=' + encodeURIComponent(this.configurationSession ?? ''), {credentials: 'same-origin', cache: 'no-store'});
                const value = await response.json();
                if (!response.ok || !Array.isArray(value.chats)) throw new Error('Telegram chats are unavailable.');
                this.render(value.chats);
            } catch (error) {
                const retry = document.createElement('button');
                retry.type = 'button';
                retry.textContent = 'Retry';
                retry.addEventListener('click', () => void this.load());
                this.shadowRoot.replaceChildren(style(), message(error instanceof Error ? error.message : 'Telegram chats are unavailable.'), retry);
            }
        }

        render(chats) {
            const form = document.createElement('form');
            const intro = message('Select the chats this Client may receive messages in.');
            const filterLabel = document.createElement('label');
            filterLabel.textContent = 'Find a chat';
            const filter = document.createElement('input');
            filter.type = 'search';
            filter.placeholder = 'Name or chat ID';
            filterLabel.append(filter);
            form.append(intro, filterLabel);
            const choices = document.createElement('fieldset');
            const legend = document.createElement('legend');
            legend.textContent = 'Allowed Telegram chats';
            choices.append(legend);
            for (const chat of chats) {
                if (!chat || typeof chat.chatId !== 'string' || typeof chat.title !== 'string') continue;
                const label = document.createElement('label');
                const box = document.createElement('input');
                box.type = 'checkbox';
                box.name = 'chat';
                box.value = chat.chatId;
                label.className = 'chat';
                const text = document.createElement('span');
                const title = document.createElement('strong');
                title.textContent = chat.title;
                const detail = document.createElement('small');
                detail.textContent = `${chat.type || 'chat'} · ${chat.chatId}`;
                text.append(title, detail);
                label.append(box, text);
                choices.append(label);
            }
            const status = document.createElement('p');
            status.setAttribute('role', 'status');
            const count = message('');
            const update = () => {
                const rows = [...choices.querySelectorAll('.chat')];
                const query = filter.value.trim().toLocaleLowerCase();
                for (const row of rows) row.hidden = !row.textContent.toLocaleLowerCase().includes(query);
                const selected = choices.querySelectorAll('input:checked').length;
                count.textContent = `${selected} selected · ${rows.filter((row) => !row.hidden).length} of ${rows.length} chats`;
                if (!rows.length) count.textContent = 'No Telegram chats available. Open a chat in Telegram, then reopen this editor.';
                else if (rows.every((row) => row.hidden)) count.textContent += ' · No matches';
            };
            count.setAttribute('role', 'status');
            filter.addEventListener('input', update);
            choices.addEventListener('change', update);
            update();
            const actions = document.createElement('p');
            actions.className = 'actions';
            const confirm = document.createElement('button');
            confirm.type = 'submit';
            confirm.textContent = 'Confirm selected chats';
            const cancel = document.createElement('button');
            cancel.type = 'button';
            cancel.textContent = 'Cancel';
            cancel.className = 'secondary';
            cancel.addEventListener('click', () => this.dispatchEvent(new CustomEvent('pde-delegation-cancel', {bubbles: true})));
            actions.append(confirm, ' ', cancel);
            form.append(count, choices, status, actions);
            form.addEventListener('submit', async (event) => {
                event.preventDefault();
                if (confirm.disabled) return;
                const chatIds = [...form.querySelectorAll('input[name="chat"]:checked')].map((item) => item.value);
                if (!chatIds.length) {
                    status.textContent = 'Select at least one chat.';
                    return;
                }
                confirm.disabled = true;
                cancel.disabled = true;
                choices.disabled = true;
                status.textContent = 'Saving Delegation…';
                try {
                    const response = await fetch(ENDPOINT, {
                        method: 'POST',
                        credentials: 'same-origin',
                        cache: 'no-store',
                        headers: {'content-type': 'application/json', 'x-pde-csrf': this.csrfToken},
                        body: JSON.stringify({configurationSession: this.configurationSession, chatIds}),
                    });
                    if (!response.ok) throw new Error('The Delegation could not be saved.');
                    this.dispatchEvent(new CustomEvent('pde-delegation-complete', {bubbles: true}));
                } catch (error) {
                    status.textContent = error instanceof Error ? error.message : 'The Delegation could not be saved.';
                    confirm.disabled = false;
                    cancel.disabled = false;
                    choices.disabled = false;
                }
            });
            this.shadowRoot.replaceChildren(style(), form);
        }
    }

    Object.defineProperty(TelegramMessageDelegation, 'pdeTelegramMessageDelegation', {value: true});
    return Object.freeze({register() {
        const existing = customElements.get('pde-telegram-message-delegation');
        if (!existing) customElements.define('pde-telegram-message-delegation', TelegramMessageDelegation);
        else if (existing.pdeTelegramMessageDelegation !== true) throw new Error('The pde-telegram-message-delegation tag is owned by an incompatible registration.');
    }});
}

function message(text) {
    const item = document.createElement('p');
    item.textContent = text;
    return item;
}

function style() {
    const item = document.createElement('style');
    item.textContent = `
        :host{display:block;font:inherit;color:inherit;min-width:0;line-height:1.5}
        *{box-sizing:border-box}[hidden]{display:none!important}
        p{margin:0 0 .75rem;overflow-wrap:anywhere}p:empty{display:none}
        fieldset{padding:0;margin:0 0 .75rem;border:0;min-width:0;max-height: min(22rem,45vh);overflow:auto}
        legend{font-weight:600;padding:0 0 .4rem}
        input[type=search]{display:block;width:100%;min-width:0;font:inherit;min-height:44px;padding:.5rem .75rem;margin:.35rem 0 .75rem;border:1px solid #74796a;border-radius:.4rem}
        .chat{display:flex;align-items:center;gap:.65rem;min-height:44px;padding:.5rem .25rem;border-top:1px solid #d9d9cd;cursor:pointer}
        .chat input{flex:0 0 auto;width:1.15rem;height:1.15rem;accent-color:#405b38}
        .chat span{min-width:0;overflow-wrap:anywhere}.chat strong{display:block;font-weight:500}.chat small{display:block;color:#626258}
        .actions{display:flex;gap:.5rem;flex-wrap:wrap;margin:0}
        button{font:inherit;min-height:44px;padding:.55rem .75rem;border:1px solid #405b38;border-radius:.4rem;background:#405b38;color:white;cursor:pointer}
        button.secondary{background:transparent;color:#405b38}button:disabled{opacity:.65;cursor:wait}
        :focus-visible{outline:3px solid #96712b;outline-offset:2px}
    `;
    return item;
}
