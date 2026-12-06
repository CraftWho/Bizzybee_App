// Dec 5 2026 (Craft): the Claude API can edit an existing quest task (name, difficulty, minutes, part).
// Two layers: the server's filter (what may be queued) and the phone (what is applied).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { cleanOp } from '../netlify/lib/inbox.mjs';

function fakeIdb() {
    const stores = {};
    const req = (v) => { const r = {}; setTimeout(() => { r.result = v; r.onsuccess && r.onsuccess(); }, 0); return r; };
    return { open() {
        const r = {}; const db = { objectStoreNames: { contains: n => !!stores[n] }, createObjectStore(n) { stores[n] = new Map(); },
            transaction(n) { const tx = {}; const st = stores[n];
                tx.objectStore = () => ({ put(v) { st.set(v.id, v); setTimeout(() => tx.oncomplete && tx.oncomplete(), 0); return {}; }, delete(id) { st.delete(id); setTimeout(() => tx.oncomplete && tx.oncomplete(), 0); return {}; }, getAll: () => req([...st.values()]), get: (id) => req(st.get(id)) });
                return tx; } };
        setTimeout(() => { r.result = db; r.onupgradeneeded && r.onupgradeneeded(); r.onsuccess && r.onsuccess(); }, 0); return r;
    } };
}
async function phone(extra = {}) {
    const data = new Map([['bizzybee_user_data', JSON.stringify({ schemaVersion: 8, user: { name: 'T' }, quests: [], hive: { bees: [], tickets: 0 }, bonusXP: [{ xp: 100 }], ...extra })]]);
    const ls = { getItem: k => data.get(k) ?? null, removeItem: k => data.delete(k), setItem: (k, v) => data.set(k, String(v)) };
    const ctx = vm.createContext({ localStorage: ls, console: { log() {}, error() {}, warn() {} }, Event, AbortSignal, setTimeout, clearTimeout,
        window: { location: { pathname: '/' }, dispatchEvent() {} }, indexedDB: fakeIdb(), netlifyIdentity: { currentUser: () => null },
        fetch: async (url) => /data(\.personal)?\.json/.test(String(url)) ? { ok: true, json: async () => JSON.parse(readFileSync(new URL('../src/core/data.json', import.meta.url), 'utf8')) } : { ok: false, json: async () => ({}) } });
    vm.runInContext(readFileSync(new URL('../src/core/db.js', import.meta.url), 'utf8') + '\nglobalThis.V = Vault;', ctx);
    await ctx.V.init();
    return ctx.V;
}
const Q = () => ({ quests: [
    { id: 'Q1', title: 'Learn to cook', category: 'main', status: 'active', tasks: [
        { id: 'q1-a', label: 'Buy a pan', module: 'Get ready', minutes: 20, difficulty: 'Easy', xp: 20, completed: false },
        { id: 'q1-b', label: 'Cook rice', module: 'First meals', minutes: 30, difficulty: 'Hard', xp: 60, completed: false },
        { id: 'q1-c', label: 'Cook eggs', module: 'First meals', completed: false, xp: 15 }] },
    { id: 'Q2', title: 'Learn finance', category: 'side', status: 'active', tasks: [
        { id: 'q2-a', label: 'Buy a pan', minutes: 10, difficulty: 'Easy', xp: 10, completed: false }] }] });
const edit = (fields, more = {}) => cleanOp({ op: 'update', kind: 'quest-task', questTitle: 'Learn to cook', label: 'Cook rice', fields, ...more });

test('server: a quest task edit must name its quest and change something', () => {
    assert.equal(cleanOp({ op: 'update', kind: 'quest-task', label: 'Cook rice', fields: { minutes: 5 } }), null, 'no quest named');
    assert.equal(edit({}), null, 'nothing to change');
    assert.equal(edit({ notes: 'x', dueDate: '2026-12-09' }), null, 'quest tasks have no notes or due date');
    const ok = edit({ label: 'Cook brown rice', minutes: 45, difficulty: 'medium', module: 'Second meals', junk: 1 });
    assert.deepEqual(ok.fields, { label: 'Cook brown rice', difficulty: 'medium', minutes: 45, module: 'Second meals' });
    assert.equal(cleanOp({ op: 'update', kind: 'quest', label: 'Learn to cook', fields: { label: 'x' } }), null, 'a quest itself still cannot be edited');
});

test('phone: renaming a task keeps its XP and its place', async () => {
    const V = await phone(Q());
    const [r] = V.applyOps([edit({ label: 'Cook brown rice' })], { src: 'claude' });
    assert.equal(r.ok, true, r.why);
    const t = V.state.quests[0].tasks[1];
    assert.equal(t.label, 'Cook brown rice'); assert.equal(t.minutes, 30); assert.equal(t.difficulty, 'Hard');
    assert.equal(V.state.quests[0].tasks.length, 3);
});

test('phone: minutes and difficulty change the task XP', async () => {
    const V = await phone(Q());
    const [r] = V.applyOps([edit({ minutes: 10, difficulty: 'easy' })], { src: 'claude' });
    assert.equal(r.ok, true, r.why);
    const t = V.state.quests[0].tasks[1];
    assert.equal(t.minutes, 10); assert.equal(t.difficulty, 'Easy'); assert.equal(t.xp, 10);
});

test('phone: only the named quest is touched when two quests have a task of the same name', async () => {
    const V = await phone(Q());
    const [r] = V.applyOps([cleanOp({ op: 'update', kind: 'quest-task', questId: 'Q2', label: 'Buy a pan', fields: { label: 'Buy a bowl' } })], { src: 'claude' });
    assert.equal(r.ok, true, r.why);
    assert.equal(V.state.quests[1].tasks[0].label, 'Buy a bowl');
    assert.equal(V.state.quests[0].tasks[0].label, 'Buy a pan');
});

test('phone: a name another task in that quest already has is refused', async () => {
    const V = await phone(Q());
    const [r] = V.applyOps([edit({ label: 'cook EGGS' })], { src: 'claude' });
    assert.equal(r.ok, false); assert.match(r.why, /already has a task/);
    assert.equal(V.state.quests[0].tasks[1].label, 'Cook rice');
});

test('phone: a task not found, or in another quest, is reported and nothing changes', async () => {
    const V = await phone(Q());
    const [a] = V.applyOps([edit({ minutes: 5 }, { label: 'Nope' })], { src: 'claude' });
    assert.equal(a.ok, false); assert.equal(a.why, 'Not found');
    const [b] = V.applyOps([edit({ minutes: 5 }, { questTitle: 'Learn finance' })], { src: 'claude' });
    assert.equal(b.ok, false);
});

test('phone: moving a task to another part puts it beside that part', async () => {
    const V = await phone(Q());
    const [r] = V.applyOps([cleanOp({ op: 'update', kind: 'quest-task', questId: 'Q1', id: 'q1-c', fields: { module: 'Get ready' } })], { src: 'claude' });
    assert.equal(r.ok, true, r.why);
    assert.equal(V.state.quests[0].tasks.map(t => t.label).join('|'), 'Buy a pan|Cook eggs|Cook rice');
    assert.equal(V.state.quests[0].tasks[1].module, 'Get ready');
});

test('phone: ticking is untouched and an edited done task stays done', async () => {
    const V = await phone(Q());
    V.applyOps([cleanOp({ op: 'complete', kind: 'quest-task', questId: 'Q1', id: 'q1-a' })], { src: 'claude' });
    const [r] = V.applyOps([cleanOp({ op: 'update', kind: 'quest-task', questId: 'Q1', id: 'q1-a', fields: { label: 'Buy a big pan' } })], { src: 'claude' });
    assert.equal(r.ok, true, r.why);
    assert.equal(V.state.quests[0].tasks[0].completed, true);
});
