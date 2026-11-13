const adapterPath=import.meta.url.startsWith('file:')?'../src/Adapter.mjs':'/resource/Adapter.mjs';
const sessionPath=import.meta.url.startsWith('file:')?'../src/Session.mjs':'/resource/Session.mjs';
const setupPath=import.meta.url.startsWith('file:')?'./setup.mjs':'/resource/Setup.mjs';
const modules=await Promise.all([import(adapterPath),import(sessionPath),import(setupPath)]);
const [adapterModule,sessionModule,setupModule]=modules;
import {definitions} from './definition.mjs';

export const session=new sessionModule.default();
export const adapter=new adapterModule.default({session,definitions});
export const createSetup=setupModule.createSetup;
