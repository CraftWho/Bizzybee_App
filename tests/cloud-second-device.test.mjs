// Nov 26 2026 (Craft): two cloud problems that cost more with every new user.
//  1. A device that is NOT the main one (a browser beside the phone app) tried to save the cloud copy back at
//     start-up. The cloud refused, start-up failed, and it tried again every 30 seconds.
//  2. A change from the inbox (Claude, voice, the PC) could be applied twice when "done" did not reach the cloud.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const tick = () => new Promise(resolve => setImmediate(resolve));
const fixture = () => ({ schemaVersion: 8, user: { name: 'Bee' }, quests: [] });
async function harness({ revision = 'r1', remoteRevision = 'r1', remote = fixture(), remoteDevice = null, main = null, items = [], isApp = false, failLoad = false } = {}) {
    const key = 'bizzybee_user_data:alice';
    const state = fixture();
    const data = new Map([['bizzybee_session', 'identity'], ['bizzybee_cloud_owner', 'alice'], ['bizzybee_device_id', 'this-device'], [key, JSON.stringify(state)],
        [key + ':dirty', 'false'], [key + ':revision', JSON.stringify(revision)], ['bizzybee_auto_sync', 'true']]);
    const localStorage = { getItem: k => data.get(k) ?? null, setItem: (k, v) => data.set(k, String(v)), removeItem: k => data.delete(k) };
    const window = new EventTarget(); window.location = { reload() { h.reloaded++; } };
    if (isApp) window.Capacitor = { isNativePlatform: () => true, Plugins: {} };
    const document = new EventTarget(); document.visibilityState = 'visible'; document.getElementById = () => null;
    const el = () => ({ style: {}, setAttribute() {}, addEventListener() {}, remove() {}, querySelector: () => ({ addEventListener() {} }) });
    document.createElement = el; document.body = { appendChild() {} }; document.documentElement = { classList: { toggle() {} } };
    const timers = [], intervals = [];
    const user = { id: 'alice', jwt: async () => 'token' };
    const Vault = { storageKey: key, state, init: async () => {}, exportFullState: () => JSON.stringify(Vault.state, null, 2),
        importFullState(value) { h.imports++; Vault.state = JSON.parse(value); data.set(key, JSON.stringify(Vault.state)); data.set(key + ':dirty', 'false'); return { ok: true }; },
        backupMeta: () => ({ level: 1, xp: 0, coins: 0 }), getLocalBackups: () => [], validateFullState() {}, createLocalBackup() { h.backups++; },
        applyOps(ops) { h.applied.push(...ops); return ops.map(() => ({ ok: true })); }, applyDiff() { return { ok: true }; } };
    // The pretend cloud answers like the real one: a save from a device that is not the main one is refused (423).
    const h = { data, key, timers, intervals, Vault, imports: 0, reloaded: 0, backups: 0, applied: [], posts: [], gets: [], box: { main, items }, failLoad, now: 1_800_000_000_000,
        respond: async (path, body) => path === 'inbox' ? { ok: true, removed: (body.ids || []).length }
            : (h.box.main && h.box.main.device !== 'this-device' && !body.becomeMain) ? { ok: false, status: 423, code: 'not-main', error: 'Your main device writes your save.' }
            : { ok: true, revision: 'r2', updatedAt: new Date().toISOString() } };
    class Clock extends Date { static now() { return h.now; } }
    const context = vm.createContext({ Date: Clock, localStorage, window, document, Vault, Event, CustomEvent, AbortSignal, bbDeviceName: () => 'Browser',
        Toast: { show() {} },
        setTimeout: fn => { timers.push(fn); return timers.length; }, clearTimeout: id => { if (id) timers[id - 1] = null; }, setInterval: fn => intervals.push(fn),
        netlifyIdentity: { currentUser: () => user, init() {}, on() {} },
        fetch: async (url, options) => {
            const path = String(url).split('/.netlify/functions/')[1];
            if (options.method === 'GET') {
                h.gets.push(path);
                if (h.failLoad) throw new Error('offline');
                if (path === 'inbox') return { ok: true, json: async () => ({ ok: true, items: h.box.items, main: h.box.main }) };
                return { ok: true, json: async () => ({ ok: true, data: remote ? JSON.stringify(remote) : null, revision: remoteRevision, encrypted: true, device: remoteDevice, updatedAt: '2026-11-26T12:00:00.000Z' }) };
            }
            const body = JSON.parse(options.body);
            h.posts.push({ path, ...body });
            const result = await h.respond(path, body);
            return { ok: result.ok, status: result.ok ? 200 : (result.status || 409), json: async () => result };
        } });
    vm.runInContext(readFileSync(new URL('../src/core/services/cloud-sync/cloud-sync.js', import.meta.url), 'utf8') + '\nglobalThis.engine = CloudSyncAuto;', context);
    h.engine = context.engine; h.window = window;
    await tick(); await tick(); await tick();
    return h;
}
const PHONE = { device: 'the-phone', name: 'Phone', at: '2026-11-21T10:00:00.000Z' };

test('a second device loads the main device\'s copy and never tries to save it back', async () => {
    const remote = fixture(); remote.user.name = 'Phone Bee';
    const h = await harness({ remoteRevision: 'r9', remote, remoteDevice: 'the-phone', main: PHONE });
    assert.equal(h.imports, 1, 'the cloud copy is loaded once');
    assert.equal(h.posts.filter(p => p.path === 'save-state').length, 0, 'no save is sent: only the main device writes');
    assert.equal(h.Vault.state.user.name, 'Phone Bee');
    assert.equal(JSON.parse(h.data.get(h.key + ':revision')), 'r9', 'it remembers which copy it has');
    assert.equal(h.engine.isViewOnly(), true);
    assert.equal(h.reloaded, 1);
});
test('a second device does not start over every 30 seconds', async () => {
    const remote = fixture(); remote.user.name = 'Phone Bee';
    const h = await harness({ remoteRevision: 'r9', remote, remoteDevice: 'the-phone', main: PHONE });
    const calls = h.gets.length;
    for (let i = 0; i < 5; i++) { h.now += 30000; for (const fn of h.intervals) fn(); await tick(); await tick(); }
    assert.equal(h.gets.filter(p => p === 'load-state').length, 1, 'the save is fetched once, not on every 30-second tick');
    assert.equal(h.gets.length, calls);
    assert.equal(h.imports, 1);
    assert.equal(h.posts.length, 0, 'and nothing is sent');
});
test('a second device that is already up to date starts, and sends nothing', async () => {
    const h = await harness({ remoteRevision: 'r1', remoteDevice: 'the-phone', main: PHONE });
    assert.equal(h.engine.isReady(), true);
    assert.equal(h.imports, 0);
    assert.equal(await h.engine.refreshFromCloud(), 'same', 'the main device saving is normal: no "which copy?" question');
    assert.equal(h.posts.length, 0);
});
test('a failed start waits longer each time before it tries again', async () => {
    const h = await harness({ failLoad: true });
    const tries = () => h.gets.filter(p => p === 'load-state').length;
    const fire = async () => { for (const fn of h.intervals) fn(); await tick(); await tick(); };
    assert.equal(tries(), 1);
    await fire(); assert.equal(tries(), 1, 'not again at once');
    h.now += 30000; await fire(); assert.equal(tries(), 2, 'again after 30 seconds');
    h.now += 30000; await fire(); assert.equal(tries(), 2, 'the second wait is a minute');
    h.now += 30000; await fire(); assert.equal(tries(), 3);
    h.now += 90000; await fire(); assert.equal(tries(), 3, 'the third wait is two minutes');
    h.failLoad = false;
    h.window.dispatchEvent(new Event('online')); await tick(); await tick();
    assert.equal(h.engine.isReady(), true, 'coming back online tries at once');
});
test('an inbox change is applied once, even when "done" does not reach the cloud', async () => {
    const item = { id: 'i1', kind: 'ops', from: 'claude', ops: [{ op: 'add', kind: 'todo', label: 'Water plants' }] };
    const h = await harness({ items: [item] });
    h.respond = async (path) => path === 'inbox' ? { ok: false, status: 503, error: 'Inbox unavailable' } : { ok: true, revision: 'r2' };
    h.box.items = [item];
    await h.engine.syncInbox(); await tick();
    const first = h.applied.length;
    assert.ok(first >= 1, 'the change is applied');
    await h.engine.syncInbox(); await tick();
    await h.engine.syncInbox(); await tick();
    assert.equal(h.applied.length, first, 'the same change is never applied again');
    h.respond = async (path, body) => path === 'inbox' ? { ok: true, removed: body.ids.length } : { ok: true, revision: 'r3' };
    const sent = h.posts.length;
    await h.engine.syncInbox(); await tick();
    const done = h.posts.slice(sent).find(p => p.path === 'inbox' && p.action === 'done');
    assert.deepEqual(done && done.ids, ['i1'], '"done" is sent again until the cloud has it');
    assert.equal(h.applied.length, first);
});
test('a new inbox change still applies after an old one was handled', async () => {
    const a = { id: 'a', kind: 'ops', from: 'claude', ops: [{ op: 'add', kind: 'todo', label: 'One' }] };
    const b = { id: 'b', kind: 'ops', from: 'claude', ops: [{ op: 'add', kind: 'todo', label: 'Two' }] };
    const h = await harness({ items: [a] });
    await h.engine.syncInbox(); await tick();
    h.box.items = [a, b];
    const n = h.applied.length;
    await h.engine.syncInbox(); await tick();
    assert.equal(h.applied.length, n + 1);
    assert.equal(h.applied.at(-1).label, 'Two');
});
