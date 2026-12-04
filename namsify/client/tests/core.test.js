import test from 'node:test';import assert from 'node:assert/strict';import {recommend} from '../src/recommend.js';
test('recommend only playable tracks and limit artist repetition',()=>{const tracks=[1,2,3].map(i=>({id:String(i),artist:'artist',genre:'pop',audio:'https://example.com/'+i}));const result=recommend([...tracks,{id:'x',artist:'other'}],[],[],{},10);assert.equal(result.length,2);assert.ok(result.every(t=>t.audio))});

import {mobileNavigation} from '../src/navigation.js';
import {sanitizeSaved} from '../src/savedState.js';
test('mobile navigation selects valid IDs, never an undefined entry',()=>{const items=[['home','Home'],['search','Search'],['library','Library'],['trending','Browse']];assert.deepEqual(mobileNavigation(items).map(x=>x[0]),['home','search','trending','library']);assert.deepEqual(mobileNavigation(items.slice(0,3)).map(x=>x[0]),['home','search','library'])});
test('legacy and malformed local library entries do not crash rendering',()=>{const t={id:1,title:'Track',artist:'Artist',audio:'https://example.com/audio'};assert.equal(sanitizeSaved('namsify_v2_liked',[null,{},t],[]).length,1);assert.deepEqual(sanitizeSaved('namsify_v2_playlists',[null,{id:'1',name:'Saved',tracks:null}],[])[0].tracks,[]);assert.equal(sanitizeSaved('namsify_user',{name:123},null).name,'');assert.deepEqual(sanitizeSaved('namsify_search_history',[null,'song'],[]),['song'])});

import {allowedLicense,archiveSearch,archiveTracks} from '../src/archiveApi.js';
test('Archive search anchors license prefixes and distinguishes service errors from empty results', async t => {
  const fetch = t.mock.method(globalThis, 'fetch', async url => {
    const query = url.searchParams.get('q');
    const unescaped = query.replaceAll('\\', '');
    assert.ok(unescaped.includes('licenseurl:http://creativecommons.org/licenses/by/*'));
    assert.ok(unescaped.includes('licenseurl:https://creativecommons.org/publicdomain/zero/*'));
    assert.ok(!query.includes('licenseurl:*'));
    return Response.json({response: {docs: []}});
  });
  assert.deepEqual(await archiveSearch('ambient'), []);
  fetch.mock.mockImplementation(async () => Response.json({error: '[BACKEND_ERROR]'}));
  await assert.rejects(archiveSearch('ambient'), /temporarily unavailable/);
});
test('archive only permits explicit open licenses',()=>{assert.ok(allowedLicense('http://creativecommons.org/licenses/by/4.0/'));assert.ok(allowedLicense('https://creativecommons.org/publicdomain/zero/1.0/'));assert.equal(allowedLicense('https://creativecommons.org/licenses/by-nc/4.0/'),'');assert.equal(allowedLicense('https://creativecommons.org.evil.test/licenses/by/4.0/'),'')});
test('archive rejects restricted items and non-MP3 or private files',()=>{const item={metadata:{licenseurl:'https://creativecommons.org/licenses/by/4.0/',creator:'Artist'},files:[{name:'song.mp3'},{name:'secret.mp3',private:'true'},{name:'../other.mp3'},{name:'song.zip'}]};assert.equal(archiveTracks('valid-id',item).length,1);assert.equal(archiveTracks('valid-id',{...item,is_dark:true}).length,0);assert.equal(archiveTracks('valid-id',{...item,metadata:{...item.metadata,'access-restricted-item':'true'}}).length,0)});

import {estimateTempo,suggestPreset,relevant} from '../src/smartAudio.js';
test('smart audio suggests genre presets and rejects silence',()=>{assert.equal(suggestPreset('Hip Hop'),'Bass boost');assert.equal(suggestPreset('Jazz'),'Late night');assert.equal(estimateTempo(new Float32Array(16000),1000),null);assert.ok(relevant({title:'Song',artist:'Artist',genre:'pop'},'artist song'));assert.equal(relevant({title:'Other',artist:'Artist'},'song'),false)});
test('tempo estimator detects a synthetic 120 BPM pulse train',()=>{const rate=1000,s=new Float32Array(rate*20);for(let i=0;i<s.length;i+=500)s.fill(.8,i,Math.min(i+20,s.length));assert.ok(Math.abs(estimateTempo(s,rate).bpm-120)<=2)});

import {queryPlan,matchTrack,normalize} from '../src/regionalSearch.js';
test('regional search preserves Indic marks and expands aliases',()=>{assert.equal(queryPlan('ਪੰਜਾਬੀ').region.id,'punjabi');assert.equal(queryPlan('हरियाणवी').region.id,'haryanvi');assert.equal(queryPlan('Haryanavi songs').region.id,'haryanvi');assert.equal(normalize('पंजाबी'),'पंजाबी');assert.ok(matchTrack({title:'Track',artist:'Diljit Dosanjh'},'Punjabi'));assert.ok(matchTrack({title:'हरियाणवी गीत'},'Haryanvi'));assert.equal(matchTrack({title:'Jazz',artist:'Other'},'Haryanvi'),false)});
