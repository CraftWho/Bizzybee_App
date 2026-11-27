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
async function app({ pick = 'keep' } = {}) {
    const key = 'bizzybee_user_data:alice';
    const mine = { schemaVersion: 8, user: { name: 'Laptop' }, quests: [], xp: 3650, level: 11 };
    const cloudCopy = { schemaVersion: 8, user: { name: 'Phone' }, quests: [], xp: 4210, level: 13 };
    const data = new Map([['bizzybee_session', 'identity'], ['bizzybee_cloud_owner', 'alice'], ['bizzybee_device_id', 'laptop'], [key, JSON.stringify(mine)],
        [key + ':dirty', 'true'], [key + ':revision', JSON.stringify('r1')], ['bizzybee_auto_sync', 'true']]);
    const localStorage = { getItem: k => data.get(k) ?? null, setItem: (k, v) => data.set(k, String(v)), removeItem: k => data.delete(k) };
    const window = new EventTarget(); window.location = { reload() { h.reloaded++; } };
    const document = new EventTarget(); document.visibilityState = 'visible'; document.getElementById = () => null;
    // A pretend page: every pop-up is recorded, and its buttons are "tapped" by the test.
    const tap = (el, k) => el.onTap && el.onTap({ target: { closest: (sel) => /data-k/.test(sel) ? { dataset: { k }, textContent: '' } : null } });
    document.createElement = () => { const el = { style: {}, setAttribute() {}, remove() { el.removed = true; }, querySelector: () => ({ addEventListener() {} }), querySelectorAll: () => [],
        addEventListener(type, fn) { if (type === 'click') el.onTap = fn; } }; return el; };
    document.body = { appendChild(el) { h.popups.push(el); setImmediate(() => tap(el, /bbf-cover/.test(el.className) ? h.pick : 'device')); } };
    document.documentElement = { classList: { toggle() {} } };
    const user = { id: 'alice', jwt: async () => 'token' };
    const Vault = { storageKey: key, state: mine, init: async () => {}, exportFullState: () => JSON.stringify(Vault.state, null, 2),
        importFullState(value) { h.imports++; Vault.state = JSON.parse(value); data.set(key, JSON.stringify(Vault.state)); data.set(key + ':dirty', 'false'); return { ok: true }; },
        backupMeta: (s) => ({ level: s.level, xp: s.xp, coins: 0 }), getLocalBackups: () => [{ id: 'b1' }], validateFullState() {}, createLocalBackup() { h.backups++; } };
    const h = { data, key, Vault, pick, imports: 0, reloaded: 0, backups: 0, popups: [], posts: [] };
    const context = vm.createContext({ localStorage, window, document, Vault, Event, CustomEvent, AbortSignal, bbDeviceName: () => 'Windows PC', Toast: { show() {} }, setImmediate,
        setTimeout: () => 1, clearTimeout() {}, setInterval() {},
        netlifyIdentity: { currentUser: () => user, init() {}, on() {} },
        fetch: async (url, options) => {
            const path = String(url).split('/.netlify/functions/')[1];
            if (options.method === 'GET') {
                if (path === 'inbox') return { ok: true, json: async () => ({ ok: true, items: [], main: null }) };
                return { ok: true, json: async () => ({ ok: true, data: JSON.stringify(cloudCopy), revision: 'r9', encrypted: true, device: 'phone', meta: { level: 13, xp: 4210, device: 'Android app' }, updatedAt: '2026-11-27T12:00:00.000Z' }) };
            }
            const b = JSON.parse(options.body);
            h.posts.push({ path, ...b });
            // The pretend cloud holds level 13 and applies the floor like the real one.
            const sent = JSON.parse(b.data);
            const refused = path === 'save-state' && sent.xp < 4210 && b.confirmLower !== true;
            const result = refused ? { ok: false, code: 'lower-progress', cloud: { level: 13, xp: 4210, device: 'Android app' }, yours: { level: sent.level, xp: sent.xp }, error: 'This copy has less progress than your cloud save. Nothing was replaced.' }
                : { ok: true, revision: 'r10', updatedAt: '2026-11-27T12:01:00.000Z' };
            return { ok: result.ok, status: result.ok ? 200 : 409, json: async () => result };
        } });
    vm.runInContext(readFileSync(new URL('../src/core/services/cloud-sync/cloud-sync.js', import.meta.url), 'utf8') + '\nglobalThis.engine = CloudSyncAuto;', context);
    h.engine = context.engine;
    for (let i = 0; i < 12; i++) await tick();
    return h;
}
test('app: picking the older device copy by mistake shows both levels, and "Keep the newer save" loads the cloud save', async () => {
    const h = await app({ pick: 'keep' });
    const floor = h.popups.filter(p => /bbf-cover/.test(p.className));
    assert.equal(floor.length, 1, 'the floor pop-up was shown once');
    assert.match(floor[0].innerHTML, /Level 13/); assert.match(floor[0].innerHTML, /Level 11/); assert.match(floor[0].innerHTML, /4,210 XP/);
    const saves = h.posts.filter(p => p.path === 'save-state');
    assert.equal(saves.some(p => p.confirmLower === true), false, 'nothing was sent as confirmed');
    assert.equal(h.Vault.state.level, 13, 'this device now holds the newer save');
    assert.equal(JSON.parse(saves.at(-1).data).level, 13, 'and the last save sent is the newer one');
    assert.equal(h.reloaded, 1);
});
test('app: "Replace anyway" sends the same copy again, confirmed', async () => {
    const h = await app({ pick: 'replace' });
    const saves = h.posts.filter(p => p.path === 'save-state');
    assert.equal(saves.length, 2);
    assert.equal(saves[0].confirmLower, undefined);
    assert.equal(saves[1].confirmLower, true);
    assert.equal(JSON.parse(saves[1].data).level, 11);
    assert.equal(saves[1].preservePrevious, true, 'the newer cloud copy goes to Backups first');
    assert.equal(h.Vault.state.level, 11);
    assert.equal(h.engine.isReady(), true);
});
test('app: the floor pop-up follows the theme (solid cover, black box, gold outline, red top, title bar)', () => {
    const src = readFileSync(new URL('../src/core/services/cloud-sync/cloud-sync.js', import.meta.url), 'utf8');
    const css = src.slice(src.indexOf('.bbf-cover{'), src.indexOf('<div class="bbf">'));
    assert.match(css, /\.bbf-cover\{[^}]*background:#050402/, 'no see-through cover');
    assert.match(css, /\.bbf\{[^}]*linear-gradient\(#1a140b,#120d06\)[^}]*border:1px solid #ffcc00;border-top:2px solid #dc143c/);
    assert.match(css, /\.bbf h2\{[^}]*Courier Prime/);
    assert.doesNotMatch(css, /rgba\(/);
});
