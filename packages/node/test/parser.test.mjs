import test from 'node:test';import assert from 'node:assert/strict';import{gzipSync}from'node:zlib';import{parseIndexBytes,gunzipIfNeeded}from'../dist/parser.js';import{diffIndexes}from'../dist/diff.js';
const json=Buffer.from(JSON.stringify({meta:{name:'Demo'},extensionList:[{name:'A',packageName:'ext.a',versionCode:1,versionName:'1.0',sources:[{id:'1',name:'A',language:'en'}]}]}));
test('parses v2 JSON index',()=>{const r=parseIndexBytes(json);assert.equal(r.format,'v2-json');assert.equal(r.extensions[0].packageName,'ext.a');assert.equal(r.store.name,'Demo');});
test('decompresses gzip JSON',()=>assert.equal(parseIndexBytes(gzipSync(json)).extensions.length,1));
test('passes through uncompressed bytes',()=>assert.deepEqual(gunzipIfNeeded(json),json));
test('refuses to guess protobuf schema',()=>assert.throws(()=>parseIndexBytes(Buffer.from([0x0a,0x01,0x41])),/exact upstream Mihon schema/));
test('diff tracks additions, removals and updates',()=>{const e=(packageName,versionCode)=>({name:packageName,packageName,versionCode:String(versionCode),versionName:String(versionCode),sources:[]});const d=diffIndexes([e('a',1),e('b',1)],[e('a',2),e('c',1)]);assert.equal(d.updated.length,1);assert.equal(d.added[0].packageName,'c');assert.equal(d.removed[0].packageName,'b');});
