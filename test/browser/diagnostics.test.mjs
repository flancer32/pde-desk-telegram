import test from 'node:test';
import assert from 'node:assert/strict';
import {createDiagnostic, readDiagnostics} from '../../web/app/diagnostics.mjs';

test('Telegram diagnostics use the selected logger and emit a bounded correlation envelope',()=>{
    const records=[];
    const logger=Object.fromEntries(['info','warn','error'].map(level=>[level,(message,data)=>records.push({level,message,data})]));
    const diagnose=createDiagnostic('attempt-42',0,logger);
    diagnose('auth: qr_failed',{phase:'qr_session_finalization',category:'telegram_qr_expired',errorClass:'DOMException'},'error');

    assert.equal(records.length,1);
    assert.equal(records[0].level,'error');
    assert.equal(records[0].message,'[TelegramDesk] auth: qr_failed');
    assert.deepEqual({...records[0].data,elapsedMs:0},{
        stage:'telegram.resource',outcome:'failed',phase:'auth: qr_failed',diagnosticId:'attempt-42',elapsedMs:0,
        subphase:'qr_session_finalization',reason:'telegram_qr_expired',errorName:'DOMException',
    });
    assert.ok(records[0].data.elapsedMs>=0);
});

test('warnings keep their level and diagnostic causes reject unrecognized values',()=>{
    const records=[];
    const logger={info:(...args)=>records.push(['info',...args]),warn:(...args)=>records.push(['warn',...args]),error:(...args)=>records.push(['error',...args])};
    createDiagnostic('attempt-7',0,logger)('lock: unavailable',{category:'private-provider-text',errorClass:'PrivateError'},'warn');
    assert.equal(records[0][0],'warn');
    assert.deepEqual(records[0][2],{
        stage:'telegram.resource',outcome:'unavailable',phase:'lock: unavailable',diagnosticId:'attempt-7',elapsedMs:records[0][2].elapsedMs,
        reason:'unknown',
    });
    assert.equal(typeof records[0][2].elapsedMs,'number');
});

test('safe Telegram lifecycle and CSP facts survive while arbitrary details are omitted',()=>{
    const records=[];
    const logger={info:(...args)=>records.push(['info',...args]),warn:(...args)=>records.push(['warn',...args]),error:(...args)=>records.push(['error',...args])};
    const diagnose=createDiagnostic('attempt-safe-facts',0,logger);
    diagnose('auth: challenge_requested',{challenge:'code',mode:'interactive',session:'attached',available:true,private:'marker'});
    diagnose('csp: violation',{directive:'connect-src',resource:'network',blockedOrigin:'wss://pluto.web.telegram.org',private:'marker'},'warn');
    diagnose('csp: violation',{directive:'connect-src',resource:'network',blockedOrigin:'wss://pluto.web.telegram.org/path?token=marker'},'warn');

    assert.deepEqual(records[0][2],{
        stage:'telegram.resource',outcome:'received',phase:'auth: challenge_requested',diagnosticId:'attempt-safe-facts',
        elapsedMs:records[0][2].elapsedMs,challenge:'code',mode:'interactive',session:'attached',available:true,
    });
    assert.deepEqual(records[1][2],{
        stage:'telegram.resource',outcome:'failed',phase:'csp: violation',diagnosticId:'attempt-safe-facts',
        elapsedMs:records[1][2].elapsedMs,directive:'connect-src',resource:'network',blockedOrigin:'wss://pluto.web.telegram.org',
    });
    assert.equal('blockedOrigin' in records[2][2],false);
    assert.equal(JSON.stringify(records).includes('marker'),false);
});

test('diagnostic helper retains sanitized local observations when no host logger is supplied',()=>{
    const before=readDiagnostics().length;
    assert.doesNotThrow(()=>createDiagnostic('attempt-no-logger',0)('setup: initializing',{private:'secret-marker'}));
    const record=readDiagnostics().at(-1);
    if (!record) throw new Error('Expected the diagnostic to be retained.');
    assert.equal(readDiagnostics().length,before+1);
    assert.equal(record.diagnosticId,'attempt-no-logger');
    assert.equal(record.phase,'setup: initializing');
    assert.equal(record.level,'info');
    assert.equal(JSON.stringify(record).includes('secret-marker'),false);
});
