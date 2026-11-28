// Nov 27 2026 (Craft): THE PROGRESS FLOOR. A save that replaces another device's copy and has less XP than the
// cloud copy is refused, unless it was confirmed on a screen that shows both levels. An old copy can never
// quietly lower a level. The device that saved last is never stopped.
import { test, mock, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { randomBytes } from 'node:crypto';

const stores = new Map();
let etag = 0;
function store(name) {
    if (!stores.has(name)) stores.set(name, new Map());
    const data = stores.get(name);
    return {
        async get(key) { return structuredClone(data.get(key)?.data ?? null); },
        async getWithMetadata(key) { return structuredClone(data.get(key) ?? null); },
        async setJSON(key, value, options = {}) {
            if (options.onlyIfNew && data.has(key) || options.onlyIfMatch && options.onlyIfMatch !== data.get(key)?.etag) return { modified: false };
            const revision = 'r' + ++etag;
            data.set(key, { data: structuredClone(value), etag: revision });
            return { modified: true, etag: revision };
        },
        list(options = {}) { return Promise.resolve({ blobs: [...data.keys()].filter(key => key.startsWith(options.prefix || '')).map(key => ({ key })) }); },
        async delete(key) { data.delete(key); }
    };
}
mock.module('@netlify/blobs', { namedExports: { getStore: ({ name }) => store(name) } });
const { default: save, lowerProgress } = await import('../netlify/functions/save-state.mjs');
const backups = (await import('../netlify/lib/cloud-store.mjs')).listBackups;
const body = (name) => JSON.stringify({ schemaVersion: 8, user: { name }, quests: [] });
const post = (b) => save(new Request('https://test.netlify.app/.netlify/functions/save-state', { method: 'POST', headers: { Authorization: 'Bearer alice' }, body: JSON.stringify(b) }));
beforeEach(() => {
    stores.clear(); etag = 0;
    process.env.BIZZYBEE_SAVE_KEY = randomBytes(32).toString('hex');
    globalThis.fetch = async (url, options) => Response.json({ id: options.headers.Authorization.slice(7) });
});
const L13 = { level: 13, xp: 4210, coins: 50, device: 'Android app' }, L11 = { level: 11, xp: 3650, coins: 40, device: 'Windows PC' };

// ---- the server ----
test('floor: which copy counts as lower', () => {
    assert.equal(lowerProgress(L13, L11), true);
    assert.equal(lowerProgress(L11, L13), false);
    assert.equal(lowerProgress(L13, { ...L13 }), false, 'the same progress is not lower');
    assert.equal(lowerProgress({ level: 13, xp: null }, { level: 11, xp: null }), true, 'no XP numbers: the level decides');
    assert.equal(lowerProgress(null, L11), false, 'an old cloud save with no numbers is never a floor');
    assert.equal(lowerProgress(L13, null), false);
    assert.equal(lowerProgress(L13, { level: null, xp: null }), false);
});
test('floor: an old copy from another device cannot replace a newer save', async () => {
    const first = await (await post({ data: body('Phone'), revision: null, device: 'phone', meta: L13 })).json();
    const stale = await post({ data: body('Laptop'), revision: first.revision, device: 'laptop', takeover: true, preservePrevious: true, meta: L11 });
    assert.equal(stale.status, 409);
    const answer = await stale.json();
    assert.equal(answer.code, 'lower-progress');
    assert.deepEqual(answer.cloud, { level: 13, xp: 4210, device: 'Android app', updatedAt: answer.cloud.updatedAt });
    assert.deepEqual(answer.yours, { level: 11, xp: 3650 });
    assert.equal((await backups('alice')).length, 0, 'nothing was written: not even a backup');
    const again = await (await post({ data: body('Phone again'), revision: first.revision, device: 'phone', meta: L13 })).json();
    assert.equal(again.ok, true, 'the cloud copy was not touched (its revision still matches)');
});
test('floor: the same copy, confirmed on the compare screen, is let through', async () => {
    const first = await (await post({ data: body('Phone'), revision: null, device: 'phone', meta: L13 })).json();
    const sure = await (await post({ data: body('Laptop'), revision: first.revision, device: 'laptop', takeover: true, preservePrevious: true, meta: L11, confirmLower: true })).json();
    assert.equal(sure.ok, true);
    assert.equal((await backups('alice')).length, 1, 'the newer cloud copy is kept in Backups');
});
test('floor: confirmLower must be exactly true', async () => {
    const first = await (await post({ data: body('Phone'), revision: null, device: 'phone', meta: L13 })).json();
    for (const v of ['true', 1, 'yes', {}]) assert.equal((await post({ data: body('Laptop'), revision: first.revision, device: 'laptop', takeover: true, meta: L11, confirmLower: v })).status, 409);
});
test('floor: the device that saved last is never stopped (unticking a task lowers XP honestly)', async () => {
    const first = await (await post({ data: body('Phone'), revision: null, device: 'phone', meta: L13 })).json();
    const lower = await (await post({ data: body('Phone, one task unticked'), revision: first.revision, device: 'phone', meta: { ...L13, xp: 4180 } })).json();
    assert.equal(lower.ok, true);
});
test('floor: a takeover with more progress, or with the very same save, passes', async () => {
    const first = await (await post({ data: body('Laptop'), revision: null, device: 'laptop', meta: L11 })).json();
    const more = await (await post({ data: body('Phone'), revision: first.revision, device: 'phone', takeover: true, meta: L13 })).json();
    assert.equal(more.ok, true);
    // Loading the cloud copy on a new device sends the same save back. A different app version may count XP
    // a little differently, so the same data must pass whatever numbers come with it.
    const same = await (await post({ data: body('Phone'), revision: more.revision, device: 'tablet', takeover: true, meta: { ...L13, xp: 4200 } })).json();
    assert.equal(same.ok, true);
});
test('floor: saves with no level or XP recorded are let through, as before', async () => {
    const first = await (await post({ data: body('Old app'), revision: null, device: 'phone' })).json();
    assert.equal((await (await post({ data: body('Laptop'), revision: first.revision, device: 'laptop', takeover: true, meta: L11 })).json()).ok, true);
    const next = await post({ data: body('Phone'), revision: null, device: 'x', takeover: true, meta: L13 });
    assert.equal(next.status, 409, 'a wrong revision is still refused the old way');
    assert.equal((await next.json()).code, undefined);
});

// ---- the app ----
const tick = () => new Promise(resolve => setImmediate(resolve));
// mine / cloud: the level and XP of the copy on this device and of the cloud copy.
// sameDevice: the cloud copy was saved by this device (a normal start, nothing to settle).
async function app({ pick = 'keep', mine = [11, 3650], cloud = [13, 4210], sameDevice = false } = {}) {
    const key = 'bizzybee_user_data:alice';
    const copy = (name, [level, xp]) => ({ schemaVersion: 8, user: { name }, quests: [], xp, level });
    const local = copy('Laptop', mine), cloudCopy = copy('Phone', cloud);
    const data = new Map([['bizzybee_session', 'identity'], ['bizzybee_cloud_owner', 'alice'], ['bizzybee_device_id', 'laptop'], [key, JSON.stringify(local)],
        [key + ':dirty', 'true'], [key + ':revision', JSON.stringify(sameDevice ? 'r9' : 'r1')], ['bizzybee_auto_sync', 'true']]);
    const localStorage = { getItem: k => data.get(k) ?? null, setItem: (k, v) => data.set(k, String(v)), removeItem: k => data.delete(k) };
    const window = new EventTarget(); window.location = { reload() { h.reloaded++; } };
    const document = new EventTarget(); document.visibilityState = 'visible'; document.getElementById = () => null;
    // A pretend page: every pop-up is recorded, and its buttons are "tapped" by the test.
    const tap = (el, k) => el.onTap && el.onTap({ target: { closest: (sel) => /data-k/.test(sel) ? { dataset: { k }, textContent: '' } : null } });
    document.createElement = () => { const el = { style: {}, setAttribute() {}, remove() { el.removed = true; }, querySelector: () => ({ addEventListener() {} }), querySelectorAll: () => [],
        addEventListener(type, fn) { if (type === 'click') el.onTap = fn; } }; return el; };
    document.body = { appendChild(el) { h.popups.push(el); setImmediate(() => tap(el, h.pick)); } };
    document.documentElement = { classList: { toggle() {} } };
    const user = { id: 'alice', jwt: async () => 'token' };
    const Vault = { storageKey: key, state: local, init: async () => {}, exportFullState: () => JSON.stringify(Vault.state, null, 2),
        importFullState(value) { h.imports++; Vault.state = JSON.parse(value); data.set(key, JSON.stringify(Vault.state)); data.set(key + ':dirty', 'false'); return { ok: true }; },
        backupMeta: (st) => ({ level: st.level, xp: st.xp, coins: 0 }), getLocalBackups: () => [{ id: 'b1' }], validateFullState() {}, createLocalBackup(reason) { h.backups.push(reason); } };
    const h = { data, key, Vault, pick, imports: 0, reloaded: 0, backups: [], popups: [], posts: [], toasts: [], cloudXp: cloud[1], cloudLevel: cloud[0] };
    const context = vm.createContext({ localStorage, window, document, Vault, Event, CustomEvent, AbortSignal, bbDeviceName: () => 'Windows PC', Toast: { show(m) { h.toasts.push(m); } }, setImmediate,
        setTimeout: () => 1, clearTimeout() {}, setInterval() {},
        netlifyIdentity: { currentUser: () => user, init() {}, on() {} },
        fetch: async (url, options) => {
            const path = String(url).split('/.netlify/functions/')[1];
            if (options.method === 'GET') {
                if (path === 'inbox') return { ok: true, json: async () => ({ ok: true, items: [], main: null }) };
                return { ok: true, json: async () => ({ ok: true, data: JSON.stringify(cloudCopy), revision: 'r9', encrypted: true, device: sameDevice ? 'laptop' : 'phone', meta: { level: cloud[0], xp: cloud[1], device: 'Android app' }, updatedAt: '2026-11-27T12:00:00.000Z' }) };
            }
            const body = JSON.parse(options.body);
            h.posts.push({ path, ...body });
            // The pretend cloud applies the floor like the real one: a replacing save with less XP is refused.
            const sent = JSON.parse(body.data);
            const refused = path === 'save-state' && (body.takeover || body.preservePrevious) && sent.xp < h.cloudXp && body.confirmLower !== true;
            const result = refused ? { ok: false, code: 'lower-progress', cloud: { level: h.cloudLevel, xp: h.cloudXp, device: 'Android app' }, yours: { level: sent.level, xp: sent.xp }, error: 'This copy has less progress than your cloud save. Nothing was replaced.' }
                : { ok: true, revision: 'r10', updatedAt: '2026-11-27T12:01:00.000Z' };
            return { ok: result.ok, status: result.ok ? 200 : 409, json: async () => result };
        } });
    vm.runInContext(readFileSync(new URL('../src/core/services/cloud-sync/cloud-sync.js', import.meta.url), 'utf8') + '\nglobalThis.engine = CloudSyncAuto;', context);
    h.engine = context.engine;
    for (let i = 0; i < 12; i++) await tick();
    return h;
}
const floorPops = (h) => h.popups.filter(p => /bbf-cover/.test(p.className));
const saves = (h) => h.posts.filter(p => p.path === 'save-state');

// Nov 27 2026 (Craft): the "Which save do you want?" screen was deleted. The copy with the most progress is kept.
test('two copies differ, the cloud has more progress: the cloud copy is loaded, with no question', async () => {
    const h = await app({ mine: [11, 3650], cloud: [13, 4210] });
    assert.equal(h.popups.length, 0, 'no pop-up at all');
    assert.equal(h.Vault.state.level, 13);
    assert.equal(h.reloaded, 1);
    assert.ok(h.backups.some(r => /before the cloud copy replaced it/.test(r)), 'this device\'s copy is kept as a backup');
    assert.equal(saves(h).length, 1); assert.equal(JSON.parse(saves(h)[0].data).level, 13);
    assert.equal(saves(h).some(p => p.confirmLower), false);
});
test('two copies differ, this device has more progress: this device is kept, the cloud copy goes to Backups', async () => {
    const h = await app({ mine: [14, 4800], cloud: [13, 4210] });
    assert.equal(h.popups.length, 0, 'no pop-up at all');
    assert.equal(h.imports, 0); assert.equal(h.reloaded, 0);
    assert.equal(h.Vault.state.level, 14);
    assert.equal(saves(h).length, 1);
    assert.equal(JSON.parse(saves(h)[0].data).level, 14);
    assert.equal(saves(h)[0].preservePrevious, true, 'the cloud copy is backed up first');
    assert.equal(saves(h)[0].confirmLower, undefined);
    assert.ok(h.toasts.some(t => /more progress, so it was kept/.test(t)), 'a notice says which copy was kept');
    assert.equal(h.engine.isReady(), true);
});
test('two copies with the same XP: the higher level wins; the very same progress loads the cloud copy', async () => {
    const lvl = await app({ mine: [14, 4210], cloud: [13, 4210] });
    assert.equal(lvl.Vault.state.level, 14); assert.equal(lvl.imports, 0);
    const same = await app({ mine: [13, 4210], cloud: [13, 4210] });
    assert.equal(same.imports, 1); assert.equal(same.Vault.state.user.name, 'Phone'); assert.equal(same.popups.length, 0);
});
test('the deleted screen is gone from the code', () => {
    const src = readFileSync(new URL('../src/core/services/cloud-sync/cloud-sync.js', import.meta.url), 'utf8');
    assert.doesNotMatch(src, /reviewCopies|Which save do you want\?<|bbr-row/);
});

// The floor still guards the buttons that replace the cloud copy on purpose ("Use this device's copy").
async function lowerCopyHere(pick) {
    const h = await app({ pick, mine: [13, 4210], cloud: [13, 4210], sameDevice: true });
    assert.equal(h.engine.isReady(), true);
    h.Vault.state = { ...h.Vault.state, user: { name: 'Old copy' }, level: 11, xp: 3650 };   // an older copy was brought back on this device
    h.posts.length = 0;
    let error = null;
    const run = h.engine.useDeviceCopy().catch(e => { error = e; });
    for (let i = 0; i < 12; i++) await tick();
    await run;
    return { h, error };
}
test('app: "Use this device\'s copy" with less progress shows both levels, and "Keep the newer save" replaces nothing', async () => {
    const { h, error } = await lowerCopyHere('keep');
    assert.equal(floorPops(h).length, 1, 'the floor pop-up was shown once');
    assert.match(floorPops(h)[0].innerHTML, /Level 13/); assert.match(floorPops(h)[0].innerHTML, /Level 11/); assert.match(floorPops(h)[0].innerHTML, /4,210 XP/);
    assert.equal(saves(h).length, 1, 'only the refused try was sent');
    assert.equal(saves(h).some(p => p.confirmLower === true), false);
    assert.match(String(error && error.message), /Kept the newer cloud save/);
});
test('app: "Replace anyway" sends the same copy again, confirmed', async () => {
    const { h, error } = await lowerCopyHere('replace');
    assert.equal(error, null);
    assert.equal(saves(h).length, 2);
    assert.equal(saves(h)[0].confirmLower, undefined);
    assert.equal(saves(h)[1].confirmLower, true);
    assert.equal(JSON.parse(saves(h)[1].data).level, 11);
    assert.equal(saves(h)[1].preservePrevious, true, 'the newer cloud copy goes to Backups first');
});
test('app: the floor pop-up follows the theme (solid cover, black box, gold outline, red top, title bar)', () => {
    const src = readFileSync(new URL('../src/core/services/cloud-sync/cloud-sync.js', import.meta.url), 'utf8');
    const css = src.slice(src.indexOf('.bbf-cover{'), src.indexOf('<div class="bbf">'));
    assert.match(css, /\.bbf-cover\{[^}]*background:#050402/, 'no see-through cover');
    assert.match(css, /\.bbf\{[^}]*linear-gradient\(#1a140b,#120d06\)[^}]*border:1px solid #ffcc00;border-top:2px solid #dc143c/);
    assert.match(css, /\.bbf h2\{[^}]*Courier Prime/);
    assert.doesNotMatch(css, /rgba\(/);
});
