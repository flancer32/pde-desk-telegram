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
            this.shadowRoot.replaceChildren(message('Loading Telegram chats…'));
            try {
                const session = await fetch('/api/v1/control/session', {credentials: 'same-origin', cache: 'no-store'});
                if (!session.ok) throw new Error('Person Session is unavailable.');
                this.csrfToken = (await session.json()).csrfToken;
                const response = await fetch(ENDPOINT + '?configurationSession=' + encodeURIComponent(this.configurationSession ?? ''), {credentials: 'same-origin', cache: 'no-store'});
                const value = await response.json();
                if (!response.ok || !Array.isArray(value.chats)) throw new Error('Telegram chats are unavailable.');
                this.render(value.chats);
            } catch (error) {
                this.shadowRoot.replaceChildren(message(error instanceof Error ? error.message : 'Telegram chats are unavailable.'));
            }
        }

        render(chats) {
            const form = document.createElement('form');
            const intro = message('Select the chats this Client may receive messages in.');
            form.append(intro);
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
                label.append(box, ` ${chat.title} (${chat.type || 'chat'})`);
                choices.append(label, document.createElement('br'));
            }
            const status = document.createElement('p');
            status.setAttribute('role', 'status');
            const actions = document.createElement('p');
            const confirm = document.createElement('button');
            confirm.type = 'submit';
            confirm.textContent = 'Confirm selected chats';
            const cancel = document.createElement('button');
            cancel.type = 'button';
            cancel.textContent = 'Cancel';
            cancel.addEventListener('click', () => this.dispatchEvent(new CustomEvent('pde-delegation-cancel', {bubbles: true})));
            actions.append(confirm, ' ', cancel);
            form.append(choices, status, actions);
            form.addEventListener('submit', async (event) => {
                event.preventDefault();
                const chatIds = [...form.querySelectorAll('input[name="chat"]:checked')].map((item) => item.value);
                if (!chatIds.length) {
                    status.textContent = 'Select at least one chat.';
                    return;
                }
                confirm.disabled = true;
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
    item.textContent = ':host{display:block;font:inherit}fieldset{margin:1rem 0;max-height:18rem;overflow:auto}button{font:inherit;padding:.5rem .75rem}label{line-height:1.8}';
    return item;
}
