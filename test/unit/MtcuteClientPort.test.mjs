import assert from 'node:assert/strict';
import test from 'node:test';
import {createPort} from '../helpers/telegram-components.mjs';
import {createSession} from '../helpers/telegram-components.mjs';
import {messageIdFromMtcute,peerIdFromMtcute,peerIdToMtcute,projectMessage} from '../../web/resource/Models.mjs';

const user=(id,name,username=null)=>({type:'user',id,displayName:name,username});
const group=(id,title)=>({type:'chat',chatType:'group',id,title,username:null});
const channel=(id,title)=>({type:'chat',chatType:'supergroup',id,title,username:'room'});
const message=(id,chat,sender,values={})=>({id,chat,sender,date:new Date('2026-11-16T10:00:00.000Z'),text:'hello',media:null,...values});

test('canonical IDs and text message projection retain non-text presence',()=>{
    assert.equal(peerIdFromMtcute(17,'user'),'user:17'); assert.equal(peerIdFromMtcute(-18,'group'),'group:18');
    assert.equal(peerIdFromMtcute(-1000000000019,'channel'),'channel:19');
    assert.equal(peerIdToMtcute('channel:19'),-1000000000019); assert.throws(()=>peerIdToMtcute('group:018'));
    assert.equal(messageIdFromMtcute(2147483647),'2147483647');
    const projected=projectMessage(message(21,channel(-1000000000021,'Room'),user(23,'Sam'),{media:{},replyToMessage:{id:20}}));
    assert.equal(projected.hasNonText,true); assert.equal(projected.text,'hello'); assert.equal(Object.hasOwn(projected,'raw'),false);
    assert.equal(projectMessage(message(22,channel(-1000000000021,'Room'),user(23,'Sam'),{text:undefined})).text,null);
});

test('port resolves peers privately and maps provider paging/search/direct retrieval',async()=>{
    const calls=[];
    const longText='😀'.repeat(4532);
    const client={
        getMe:async()=>user(7,'Ada','ada'),getUser:async id=>{calls.push(['getUser',id]);return user(typeof id==='number'?id:23,'Sam','sam');},
        getChat:async id=>{calls.push(['getChat',id]);return channel(id,'Room');},getPeer:async username=>username==='sam'?user(23,'Sam','sam'):username==='publicchannel'?{...channel(-1003007063592,'Public channel'),username}:user(90,'Public user',username),getContacts:async()=>[user(23,'Sam','sam')],
        async *iterDialogs(params){calls.push(['iterDialogs',params]);yield {peer:{...group(-9,'Friends'),inputPeer:{peerId:9}},unreadCount:2,lastMessage:message(31,group(-9,'Friends'),user(7,'Ada'),{text:longText}),raw:{topMessage:31},};},
        getHistory:async id=>{calls.push(['getHistory',id]);const out=/** @type {any} */ ([message(41,channel(id,'Room'),user(7,'Ada'),{media:{}})]);out.next={id:40,date:0};return out;},
        getMessages:async(_id,ids)=>{calls.push(['getMessages',ids]);return [message(41,channel(-1000000000012,'Room'),user(7,'Ada')),null];},
        searchMessages:async params=>{calls.push(['searchMessages',params]);const out=/** @type {any} */ ([message(41,channel(params.chatId,'Room'),user(7,'Ada'))]);out.next=40;return out;},
        searchGlobal:async params=>{calls.push(['searchGlobal',params]);const out=/** @type {any} */ ([message(41,channel(-1000000000012,'Room'),user(7,'Ada'))]);out.next={peer:{},id:40,rate:1};return out;},
        sendText:async(peer,text)=>message(42,peer,user(7,'Ada'),{text}),editMessage:async({chatId,message:id,text})=>message(id,chatId,user(7,'Ada'),{text}),
        forwardMessagesById:async({toChatId,messages})=>messages.map((id,index)=>message(50+index,toChatId,user(7,'Ada'),{text:`forward ${id}`})),readHistory:async()=>undefined,
    };
    const port=createPort(/** @type {any} */ (client));
    assert.deepEqual(Object.keys(port),[]); assert.equal((await port.getIdentity()).id,'user:7');
    assert.equal((await port.resolvePeer('channel:12')).id,'channel:12');
    assert.equal((await port.findPeers('@sam')).length,1);
    assert.deepEqual(await port.findPeers('@publicchannel'),[{id:'channel:3007063592',kind:'channel',name:'Public channel',username:'publicchannel'}]);
    assert.equal((await port.findPeers('@publicuser'))[0].id,'user:90');
    assert.deepEqual(await port.findPeers('publicchannel'),[]);
    const dialogs=await port.listDialogs(1); assert.equal(dialogs.items[0].peer.id,'group:9'); assert.equal(dialogs.items[0].lastMessage.text,longText); assert.ok(dialogs.nextOffset);
    const history=await port.listMessages('channel:12',1); assert.equal(history.items[0].hasNonText,true); assert.equal(history.nextOffset.id,40);
    assert.equal((await port.getMessages('channel:12',['41','42'])).length,1);
    assert.equal((await port.searchMessages('hello',undefined,1)).nextOffset.id,40);
    assert.equal((await port.searchMessages('hello','channel:12',1)).items[0].peerId,'channel:12');
    assert.equal((await port.sendText('channel:12','sent')).id,'42');
    assert.equal((await port.editMessage('channel:12','41','edited')).text,'edited');
    assert.equal((await port.forwardMessages('channel:12',['41'],'channel:13')).length,1);
    assert.deepEqual(await port.markRead('channel:12','41'),{peerId:'channel:12',throughMessageId:'41'});
    assert.equal(calls.some(call=>JSON.stringify(call).includes('accessHash')),false);
});

test('existing Session owns one attached client and revokes the port and cursors on detach',async()=>{
    const client={getMe:async()=>user(7,'Ada'),getChat:async id=>channel(id,'Room'),getUser:async id=>user(id,'Sam'),getPeer:async()=>{},getContacts:async()=>[],
        async *iterDialogs(){},getHistory:async()=>[],getMessages:async()=>[],searchMessages:async()=>[],searchGlobal:async()=>[],sendText:async()=>{},editMessage:async()=>{},forwardMessagesById:async()=>[],readHistory:async()=>{}};
    const session=createSession(); assert.throws(()=>session.getMtcutePort(),{code:'unavailable'}); session.attach(/** @type {any} */ (client));
    const port=session.getMtcutePort(); assert.equal(session.getMtcutePort(),port); assert.equal((await port.getIdentity()).id,'user:7');
    session.detach(); await assert.rejects(port.getIdentity(),{code:'unavailable'});
});

test('port hides provider failures',async()=>{
    const client={getMe:async()=>{throw Object.assign(new Error('private provider detail'),{code:'PRIVATE'});},getChat(){},getUser(){},getPeer(){},getContacts(){},iterDialogs(){},getHistory(){},getMessages(){},searchMessages(){},searchGlobal(){},sendText(){},editMessage(){},forwardMessagesById(){},readHistory(){}};
    await assert.rejects(createPort(/** @type {any} */ (client)).getIdentity(),/** @param {any} error */ error=>error.message==='Telegram provider request failed.'&&!String(error).includes('private provider detail'));
});
