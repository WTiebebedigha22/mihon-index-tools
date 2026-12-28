import test from 'node:test';
import assert from 'node:assert/strict';
import { parseIndexSource } from '../dist/parser.js';

const url = process.env.MIHON_LIVE_INDEX_URL;
test('decodes the live Keiyoushi index.pb', { skip: !url }, async () => {
  const result = await parseIndexSource(url);
  assert.equal(result.format, 'mihon-protobuf');
  assert.ok(result.extensions.length > 0, 'Keiyoushi index should contain extensions');
  assert.ok(result.extensions.every(e => e.packageName.length > 0), 'extensions should have package names');
  assert.ok(result.extensions.some(e => e.sources.length > 0), 'index should expose source metadata');
  assert.ok(result.extensions.some(e => e.apkUrl.startsWith('https://')), 'index should expose APK URLs');
});
