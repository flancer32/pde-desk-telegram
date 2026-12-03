import Session from '../../web/resource/Session.mjs';
import PortFactory from '../../web/resource/MtcuteClientPort.mjs';
import Models from '../../web/resource/Models.mjs';
import {MtPeerNotFoundError} from '@mtcute/web';

const models = Models();
const mtcuteClientPortFactory = new PortFactory({models, mtPeerNotFoundErrorProvider:{resolve:async()=>MtPeerNotFoundError}});
export const createSession = options => new Session({...options, mtcuteClientPortFactory});
/** @param {any} client @returns {any} */
export const createPort = client => mtcuteClientPortFactory.create(client);
