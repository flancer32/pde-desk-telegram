const adapterPath=import.meta.url.startsWith('file:')?'../resource/Adapter.mjs':'/own/resource/Adapter.mjs';
const sessionPath=import.meta.url.startsWith('file:')?'../resource/Session.mjs':'/own/resource/Session.mjs';
const setupPath=import.meta.url.startsWith('file:')?'./setup.mjs':'/own/resource/Setup.mjs';
const modules=await Promise.all([import(adapterPath),import(sessionPath),import(setupPath)]);
const [adapterModule,sessionModule,setupModule]=modules;
import {definitions} from './definition.mjs';

export const session=new sessionModule.default();
export const adapter=new adapterModule.default({session,definitions});
export const createSetup=setupModule.createSetup;
