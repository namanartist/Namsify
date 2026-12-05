import test from 'node:test';
import assert from 'node:assert/strict';
import {validateMedia,audioTypes,imageTypes} from '../src/artistApi.js';
test('accepts supported bounded artist media',()=>{assert.equal(validateMedia(new Blob(['a'],{type:'audio/mpeg'}),audioTypes,20),'mp3');assert.equal(validateMedia(new Blob(['a'],{type:'image/webp'}),imageTypes,20),'webp');});
test('rejects unsupported, empty, or oversized files',()=>{for(const blob of [new Blob(['x'],{type:'text/html'}),new Blob([],{type:'audio/mpeg'}),new Blob(['too long'],{type:'audio/mpeg'})])assert.throws(()=>validateMedia(blob,audioTypes,3));});
