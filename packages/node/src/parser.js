import { readFile } from 'node:fs/promises';
import { gunzipSync } from 'node:zlib';
export function gunzipIfNeeded(input) { return input.length >= 2 && input[0] === 0x1f && input[1] === 0x8b ? gunzipSync(input) : input; }
const str = (v, d = '') => typeof v === 'string' || typeof v === 'number' ? String(v) : d;
function normalize(value) {
 const e = value && typeof value === 'object' ? value : {};
 const sources = Array.isArray(e.sources) ? e.sources.map(v => { const s = v && typeof v === 'object' ? v : {}; return { id: str(s.id), name: str(s.name), language: str(s.language ?? s.lang), ...(typeof s.homeUrl === 'string' ? { homeUrl: s.homeUrl } : {}), ...(Array.isArray(s.mirrorUrls) ? { mirrorUrls: s.mirrorUrls.map(String) } : {}) }; }) : [];
 const resources = e.resources && typeof e.resources === 'object' ? e.resources : {};
 const apkUrl = typeof resources.apkUrl === 'string' ? resources.apkUrl : typeof e.apk === 'string' ? e.apk : undefined;
 return { name: str(e.name), packageName: str(e.packageName ?? e.pkg), versionCode: str(e.versionCode ?? e.code, '0'), versionName: str(e.versionName ?? e.version), ...(typeof e.contentWarning === 'string' ? { contentWarning: e.contentWarning } : {}), ...(apkUrl ? { apkUrl } : {}), sources };
}
export async function loadBytes(source) { if (/^https?:\/\//i.test(source)) { const r = await fetch(source); if (!r.ok) throw new Error(`Fetch failed (${r.status} ${r.statusText}): ${source}`); return Buffer.from(await r.arrayBuffer()); } return readFile(source); }
export function parseIndexBytes(raw) {
 const bytes = gunzipIfNeeded(raw), text = bytes.toString('utf8').trim();
 if (!text.startsWith('{') && !text.startsWith('[')) throw new Error('Binary protobuf index detected. Decoding is disabled until the exact upstream Mihon schema is vendored; refusing to guess field numbers.');
 const doc = JSON.parse(text); if (Array.isArray(doc)) return { format: 'legacy-json', extensions: doc.map(normalize) };
 if (!doc || typeof doc !== 'object') throw new Error('Unsupported JSON index shape');
 const meta = doc.meta && typeof doc.meta === 'object' ? doc.meta : doc;
 const list = Array.isArray(doc.extensionList) ? doc.extensionList : Array.isArray(doc.extensions) ? doc.extensions : [];
 return { format: 'v2-json', store: { ...(typeof meta.name === 'string' ? { name: meta.name } : {}), ...(typeof meta.badgeLabel === 'string' ? { badgeLabel: meta.badgeLabel } : {}), ...(typeof meta.signingKey === 'string' ? { signingKey: meta.signingKey } : {}), ...(typeof meta.iconUrl === 'string' ? { iconUrl: meta.iconUrl } : {}) }, extensions: list.map(normalize) };
}
export async function parseIndexSource(source) { return parseIndexBytes(await loadBytes(source)); }
