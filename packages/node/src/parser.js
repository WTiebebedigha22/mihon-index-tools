import { readFile } from 'node:fs/promises';
import { gunzipSync } from 'node:zlib';

export function gunzipIfNeeded(input) {
  return input.length >= 2 && input[0] === 0x1f && input[1] === 0x8b ? gunzipSync(input) : input;
}
const str = (v, d = '') => typeof v === 'string' || typeof v === 'number' || typeof v === 'bigint' ? String(v) : d;

function readVarint(bytes, state) {
  let value = 0n, shift = 0n;
  while (state.pos < bytes.length) {
    const b = bytes[state.pos++];
    value |= BigInt(b & 0x7f) << shift;
    if ((b & 0x80) === 0) return value;
    shift += 7n;
    if (shift > 70n) throw new Error('Invalid protobuf varint');
  }
  throw new Error('Truncated protobuf varint');
}
function fields(input) {
  const bytes = Buffer.from(input), state = { pos: 0 }, out = [];
  while (state.pos < bytes.length) {
    const tag = Number(readVarint(bytes, state)), field = tag >>> 3, wire = tag & 7;
    if (!field) throw new Error('Invalid protobuf field number 0');
    if (wire === 0) out.push({ field, wire, value: readVarint(bytes, state) });
    else if (wire === 1) { if (state.pos + 8 > bytes.length) throw new Error('Truncated protobuf fixed64'); out.push({ field, wire, value: bytes.subarray(state.pos, state.pos += 8) }); }
    else if (wire === 2) { const n = Number(readVarint(bytes, state)); if (!Number.isSafeInteger(n) || n < 0 || state.pos + n > bytes.length) throw new Error('Invalid protobuf length'); out.push({ field, wire, value: bytes.subarray(state.pos, state.pos += n) }); }
    else if (wire === 5) { if (state.pos + 4 > bytes.length) throw new Error('Truncated protobuf fixed32'); out.push({ field, wire, value: bytes.subarray(state.pos, state.pos += 4) }); }
    else throw new Error(`Unsupported protobuf wire type ${wire}`);
  }
  return out;
}
const all = (fs, n, w = 2) => fs.filter(f => f.field === n && f.wire === w).map(f => f.value);
const one = (fs, n, w = 2) => all(fs, n, w).at(-1);
const text = (fs, n, fallback = '') => { const v = one(fs, n); return v ? v.toString('utf8') : fallback; };
function parseSource(raw) {
  const f = fields(raw);
  return { id: str(one(f, 1, 0) ?? 0n), name: text(f, 2), language: text(f, 3), homeUrl: text(f, 4), mirrorUrls: all(f, 5).map(v => v.toString('utf8')) };
}
function parseExtension(raw) {
  const f = fields(raw), resources = fields(one(f, 3) ?? Buffer.alloc(0));
  const warning = Number(one(f, 7, 0) ?? 0n);
  return {
    name: text(f, 1), packageName: text(f, 2),
    versionCode: str(one(f, 5, 0) ?? 0n), versionName: text(f, 6),
    extensionLib: text(f, 4),
    contentWarning: ['UNSPECIFIED', 'SAFE', 'MIXED', 'NSFW'][warning] ?? 'UNSPECIFIED',
    apkUrl: text(resources, 1), iconUrl: text(resources, 2),
    sources: all(f, 8).map(parseSource)
  };
}
function parseProto(input) {
  const root = fields(input), contact = fields(one(root, 4) ?? Buffer.alloc(0));
  const listBytes = one(root, 101);
  const list = listBytes ? fields(listBytes) : [];
  const extensions = all(list, 1).map(parseExtension);
  if (!extensions.length && !listBytes) throw new Error('Protobuf payload is not a Mihon NetworkExtensionStore (missing extensionList field 101)');
  return {
    format: 'mihon-protobuf',
    store: {
      name: text(root, 1), badgeLabel: text(root, 2), signingKey: text(root, 3),
      contact: { website: text(contact, 1), discord: text(contact, 2) },
      iconUrl: text(root, 5), extensionListUrl: text(root, 102)
    },
    extensions: extensions.map(e => ({
      name: e.name, packageName: e.packageName, versionCode: e.versionCode,
      versionName: e.versionName, extensionLib: e.extensionLib,
      contentWarning: e.contentWarning, apkUrl: e.apkUrl, iconUrl: e.iconUrl, sources: e.sources
    }))
  };
}
function normalize(value) {
 const e = value && typeof value === 'object' ? value : {};
 const sources = Array.isArray(e.sources) ? e.sources.map(v => { const s = v && typeof v === 'object' ? v : {}; return { id: str(s.id), name: str(s.name), language: str(s.language ?? s.lang), ...(typeof s.homeUrl === 'string' ? { homeUrl: s.homeUrl } : {}), ...(Array.isArray(s.mirrorUrls) ? { mirrorUrls: s.mirrorUrls.map(String) } : {}) }; }) : [];
 const resources = e.resources && typeof e.resources === 'object' ? e.resources : {};
 const apkUrl = typeof resources.apkUrl === 'string' ? resources.apkUrl : typeof e.apkUrl === 'string' ? e.apkUrl : typeof e.apk === 'string' ? e.apk : undefined;
 return { name: str(e.name), packageName: str(e.packageName ?? e.pkg), versionCode: str(e.versionCode ?? e.code, '0'), versionName: str(e.versionName ?? e.version), ...(typeof e.contentWarning === 'string' ? { contentWarning: e.contentWarning } : {}), ...(apkUrl ? { apkUrl } : {}), sources };
}
export async function loadBytes(source) { if (/^https?:\/\//i.test(source)) { const r = await fetch(source); if (!r.ok) throw new Error(`Fetch failed (${r.status} ${r.statusText}): ${source}`); return Buffer.from(await r.arrayBuffer()); } return readFile(source); }
export function parseIndexBytes(raw) {
 const bytes = gunzipIfNeeded(raw), textValue = bytes.toString('utf8').trim();
 if (textValue.startsWith('{') || textValue.startsWith('[')) {
   const doc = JSON.parse(textValue);
   if (Array.isArray(doc)) return { format: 'legacy-json', extensions: doc.map(normalize) };
   if (!doc || typeof doc !== 'object') throw new Error('Unsupported JSON index shape');
   const meta = doc.meta && typeof doc.meta === 'object' ? doc.meta : doc;
   const list = Array.isArray(doc.extensionList) ? doc.extensionList : Array.isArray(doc.extensions) ? doc.extensions : [];
   return { format: 'v2-json', store: { ...(typeof meta.name === 'string' ? { name: meta.name } : {}), ...(typeof meta.badgeLabel === 'string' ? { badgeLabel: meta.badgeLabel } : {}), ...(typeof meta.signingKey === 'string' ? { signingKey: meta.signingKey } : {}), ...(typeof meta.iconUrl === 'string' ? { iconUrl: meta.iconUrl } : {}) }, extensions: list.map(normalize) };
 }
 return parseProto(bytes);
}
export async function parseIndexSource(source) { return parseIndexBytes(await loadBytes(source)); }
