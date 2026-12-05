import test from 'node:test';
import assert from 'node:assert/strict';
import handler from '../api/listen-room.js';
import {trackRef,encodeTrackRef,decodeTrackRef} from '../src/sharedTrack.js';
test('share references preserve Unicode and never accept arbitrary provider URLs',()=>{
 const ref='archive:example:पंजाबी/song.mp3';
 assert.equal(decodeTrackRef(encodeTrackRef(ref)),ref);
 assert.equal(trackRef({id:'abc',provider:'Audius'}),'a:abc');
 assert.equal(trackRef({id:'abc',provider:'unknown'}),null);
 assert.equal(decodeTrackRef('not valid!'),'');
});
test('room lifecycle and host-only control',async t=>{
 const original=globalThis.fetch,oldUrl=process.env.UPSTASH_REDIS_REST_URL,oldToken=process.env.UPSTASH_REDIS_REST_TOKEN;
 process.env.UPSTASH_REDIS_REST_URL='https://redis.example';process.env.UPSTASH_REDIS_REST_TOKEN='test-only';
 const store=new Map();
 globalThis.fetch=async(_url,opts)=>{
 const [cmd,...args]=JSON.parse(opts.body);let result;
 if(cmd==='SET'){if(store.has(args[0]))result=null;else{store.set(args[0],args[1]);result='OK'}}
 if(cmd==='GET')result=store.get(args[0])||null;
 if(cmd==='EVAL'){const [script,num,key,before,after]=args;result=store.get(key)===before?1:0;if(result)store.set(key,after)}
 if(cmd==='DEL'){result=Number(store.delete(args[0]))}
 return {ok:true,json:async()=>({result})};
 };
 t.after(()=>{globalThis.fetch=original;if(oldUrl===undefined)delete process.env.UPSTASH_REDIS_REST_URL;else process.env.UPSTASH_REDIS_REST_URL=oldUrl;if(oldToken===undefined)delete process.env.UPSTASH_REDIS_REST_TOKEN;else process.env.UPSTASH_REDIS_REST_TOKEN=oldToken});
 async function request(body){let status;let data;await handler({method:'POST',body},{setHeader(){},status(n){status=n;return this},json(v){data=v}});return {status,data}}
 const made=await request({action:'create',track:'a:abc',position:0,playing:false});assert.equal(made.status,201);
 const {id,host}=made.data;assert.equal(id.length,32);assert.notEqual(id,host);assert.equal('host' in made.data.state,false);
 const read=await request({action:'read',id});assert.equal(read.data.state.track,'a:abc');assert.equal('host' in read.data.state,false);
 assert.equal((await request({action:'update',id,host:id,track:'a:abc',position:2,playing:true})).status,403);
 const update=await request({action:'update',id,host,track:'a:abc',position:2,playing:true});assert.equal(update.status,200);assert.equal(update.data.state.playing,true);assert.equal(update.data.state.version,2);
 assert.equal((await request({action:'update',id,host,track:'https://example.com/a.mp3',position:0,playing:true})).status,400);
 assert.equal((await request({action:'end',id,host})).status,200);assert.equal((await request({action:'read',id})).status,404);
});
