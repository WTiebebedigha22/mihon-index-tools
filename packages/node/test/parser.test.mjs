import test from 'node:test';import { readFile } from 'node:fs/promises';import assert from 'node:assert/strict';import{gzipSync}from'node:zlib';import{parseIndexBytes,gunzipIfNeeded}from'../dist/parser.js';import{diffIndexes}from'../dist/diff.js';
const json=Buffer.from(JSON.stringify({meta:{name:'Demo'},extensionList:[{name:'A',packageName:'ext.a',versionCode:1,versionName:'1.0',sources:[{id:'1',name:'A',language:'en'}]}]}));
function vi(n){const a=[];let x=BigInt(n);while(x>127n){a.push(Number(x&127n)|128);x>>=7n;}a.push(Number(x));return a;}function v(f,n){return[...vi((f<<3)|0),...vi(n)];}function b(f,x){return[...vi((f<<3)|2),...vi(x.length),...x];}function s(f,x){return b(f,[...Buffer.from(x)]);}
const src=[...v(1,123),...s(2,'Example'),...s(3,'en'),...s(4,'https://example.org'),...s(5,'https://mirror.example.org')],res=[...s(1,'https://example.org/app.apk'),...s(2,'https://example.org/icon.png')],ext=[...s(1,'Example Extension'),...s(2,'eu.example.extension'),...b(3,res),...s(4,'1.0'),...v(5,42),...s(6,'1.2.3'),...v(7,2),...b(8,src)],proto=Buffer.from([...s(1,'Example Store'),...s(2,'Stable'),...s(3,'abc123'),...b(101,b(1,ext))]);
test('parses v2 JSON',()=>{const r=parseIndexBytes(json);assert.equal(r.format,'v2-json');assert.equal(r.extensions[0].packageName,'ext.a');});
test('decompresses gzip JSON',()=>assert.equal(parseIndexBytes(gzipSync(json)).extensions.length,1));
test('decodes Mihon protobuf metadata and nested sources',()=>{const r=parseIndexBytes(proto);assert.equal(r.format,'mihon-protobuf');assert.equal(r.store.name,'Example Store');assert.equal(r.extensions[0].packageName,'eu.example.extension');assert.equal(r.extensions[0].versionCode,'42');assert.equal(r.extensions[0].contentWarning,'MIXED');assert.equal(r.extensions[0].sources[0].id,'123');assert.equal(r.extensions[0].apkUrl,'https://example.org/app.apk');});
test('decodes gzip protobuf',()=>assert.equal(parseIndexBytes(gzipSync(proto)).extensions[0].name,'Example Extension'));
test('passes through ordinary bytes',()=>assert.deepEqual(gunzipIfNeeded(json),json));
test('rejects malformed protobuf',()=>assert.throws(()=>parseIndexBytes(Buffer.from([10,128])),/Truncated protobuf/));
test('diff tracks additions, removals and updates',()=>{const e=(p,n)=>({name:p,packageName:p,versionCode:String(n),versionName:String(n),sources:[]}),d=diffIndexes([e('a',1),e('b',1)],[e('a',2),e('c',1)]);assert.equal(d.updated.length,1);assert.equal(d.added[0].packageName,'c');assert.equal(d.removed[0].packageName,'b');});

test('decodes a real MHRepo index.pb fixture', async () => {
  const raw = await readFile(new URL('./fixtures/mhrepo-index.pb', import.meta.url));
  const result = parseIndexBytes(raw);
  assert.equal(result.format, 'mihon-protobuf');
  assert.ok(result.extensions.length > 0, 'real index should contain extensions');
  assert.ok(result.extensions.every(e => e.packageName.length > 0), 'every extension should have a package name');
  assert.ok(result.extensions.every(e => e.versionCode !== '0'), 'every extension should carry a version code');
  assert.ok(result.extensions.some(e => e.sources.length > 0), 'real index should include source metadata');
  assert.ok(result.extensions.some(e => e.apkUrl.startsWith('https://')), 'real index should include downloadable APK URLs');
});
