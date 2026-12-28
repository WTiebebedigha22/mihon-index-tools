import test from 'node:test';import assert from 'node:assert/strict';import{gzipSync}from'node:zlib';import{parseIndexBytes,gunzipIfNeeded}from'../dist/parser.js';import{diffIndexes}from'../dist/diff.js';
const json=Buffer.from(JSON.stringify({meta:{name:'Demo'},extensionList:[{name:'A',packageName:'ext.a',versionCode:1,versionName:'1.0',sources:[{id:'1',name:'A',language:'en'}]}]}));
function vi(n){const a=[];let x=BigInt(n);while(x>127n){a.push(Number(x&127n)|128);x>>=7n;}a.push(Number(x));return a;}
function v(f,n){return [...vi((f<<3)|0),...vi(n)];}
function b(f,bytes){return [...vi((f<<3)|2),...vi(bytes.length),...bytes];}
function s(f,value){return b(f,[...Buffer.from(value)]);}
const source=[...v(1,123),...s(2,'Example'),...s(3,'en'),...s(4,'https://example.org'),...s(5,'https://mirror.example.org')];
const resources=[...s(1,'https://example.org/app.apk'),...s(2,'https://example.org/icon.png')];
const extension=[...s(1,'Example Extension'),...s(2,'eu.example.extension'),...b(3,resources),...s(4,'1.0'),...v(5,42),...s(6,'1.2.3'),...v(7,2),...b(8,source)];
const list=b(1,extension);
const proto=Buffer.from([...s(1,'Example Store'),...s(2,'Stable'),...s(3,'abc123'),...b(101,list)]);
test('parses v2 JSON index',()=>{const r=parseIndexBytes(json);assert.equal(r.format,'v2-json');assert.equal(r.extensions[0].packageName,'ext.a');assert.equal(r.store.name,'Demo');});
test('decompresses gzip JSON',()=>assert.equal(parseIndexBytes(gzipSync(json)).extensions.length,1));
test('parses Mihon protobuf index.pb metadata and nested sources',()=>{const r=parseIndexBytes(proto);assert.equal(r.format,'mihon-protobuf');assert.equal(r.store.name,'Example Store');assert.equal(r.extensions[0].packageName,'eu.example.extension');assert.equal(r.extensions[0].versionCode,'42');assert.equal(r.extensions[0].contentWarning,'MIXED');assert.equal(r.extensions[0].sources[0].id,'123');assert.equal(r.extensions[0].apkUrl,'https://example.org/app.apk');});
test('parses gzip-compressed protobuf index.pb',()=>assert.equal(parseIndexBytes(gzipSync(proto)).extensions[0].name,'Example Extension'));
test('passes through uncompressed bytes',()=>assert.deepEqual(gunzipIfNeeded(json),json));
test('rejects malformed protobuf',()=>assert.throws(()=>parseIndexBytes(Buffer.from([0x0a,0x80])),/Truncated protobuf/));
test('diff tracks additions, removals and updates',()=>{const e=(packageName,versionCode)=>({name:packageName,packageName,versionCode:String(versionCode),versionName:String(versionCode),sources:[]});const d=diffIndexes([e('a',1),e('b',1)],[e('a',2),e('c',1)]);assert.equal(d.updated.length,1);assert.equal(d.added[0].packageName,'c');assert.equal(d.removed[0].packageName,'b');});
