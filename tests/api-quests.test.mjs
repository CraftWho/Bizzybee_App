// Nov 26 2026 (Craft): the Claude API can add a quest and add a task to a quest.
// Three layers: the server's filter (what may be queued), the phone (what is applied), and the PC tool.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { cleanOp, MAX_QUEST_TASKS } from '../netlify/lib/inbox.mjs';
import { summarize } from '../netlify/functions/api.mjs';
import { parseQuestDraft, questOp, buildOps, parseArgs } from '../tools/bb-api.mjs';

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
const QUEST = { op: 'add', kind: 'quest', label: 'Learn to cook', objective: 'Cook five dinners.', tasks: [
    { label: 'Buy a pan', minutes: 20, module: 'Get ready' }, { label: 'Cook rice', minutes: 30, difficulty: 'hard', module: 'First meals' }, { label: 'Cook eggs', module: 'First meals' }] };

// ---- the server ----
test('server: a quest with tasks is accepted and cleaned; bad ones are refused', () => {
    const ok = cleanOp({ ...QUEST, junk: 'x', focus: 'yes', category: 'weird', deadline: 'soon' });
    assert.equal(ok.kind, 'quest'); assert.equal(ok.label, 'Learn to cook'); assert.equal(ok.tasks.length, 3);
    assert.equal(ok.junk, undefined, 'unknown fields are dropped');
    assert.equal(ok.focus, undefined, 'focus must be exactly true');
    assert.equal(ok.category, undefined); assert.equal(ok.deadline, undefined);
    assert.deepEqual(ok.tasks[1], { label: 'Cook rice', minutes: 30, difficulty: 'hard', module: 'First meals' });
    assert.equal(cleanOp({ ...QUEST, focus: true, category: 'side', deadline: '2027-01-31' }).focus, true);
    assert.equal(cleanOp({ ...QUEST, tasks: [] }), null, 'a quest needs a task');
    assert.equal(cleanOp({ ...QUEST, tasks: undefined }), null);
    assert.equal(cleanOp({ ...QUEST, label: '' }), null);
    assert.equal(cleanOp({ ...QUEST, tasks: [{ label: 'ok' }, { minutes: 5 }] }), null, 'every task needs a name');
    assert.equal(cleanOp({ ...QUEST, tasks: Array.from({ length: MAX_QUEST_TASKS + 1 }, (_, i) => ({ label: 't' + i })) }), null, 'too many tasks');
    assert.ok(cleanOp({ ...QUEST, tasks: Array.from({ length: MAX_QUEST_TASKS }, (_, i) => ({ label: 't' + i })) }));
    assert.equal(cleanOp({ ...QUEST, sourceUrl: 'javascript:alert(1)' }).sourceUrl, undefined, 'only web links');
    assert.equal(cleanOp({ ...QUEST, sourceUrl: 'https://example.com/course' }).sourceUrl, 'https://example.com/course');
});
test('server: a quest can only be added, never changed or removed through the API', () => {
    for (const op of ['remove', 'update', 'complete', 'uncomplete']) assert.equal(cleanOp({ op, kind: 'quest', label: 'Learn to cook' }), null, op);
});
test('server: a new quest task must name its quest', () => {
    assert.equal(cleanOp({ op: 'add', kind: 'quest-task', label: 'Cook pasta' }), null);
    const ok = cleanOp({ op: 'add', kind: 'quest-task', label: 'Cook pasta', questTitle: 'Learn to cook', module: 'First meals', minutes: 25 });
    assert.deepEqual(ok, { op: 'add', kind: 'quest-task', label: 'Cook pasta', questTitle: 'Learn to cook', module: 'First meals', minutes: 25 });
    assert.ok(cleanOp({ op: 'complete', kind: 'quest-task', label: 'Cook pasta' }), 'ticking an existing task still needs no quest name');
});
test('server: the summary lists each quest\'s tasks and which quest is in focus', () => {
    const s = summarize({ activeQuestId: 'Q1', quests: [{ id: 'Q1', title: 'One', category: 'main', tasks: [{ id: 'a', label: 'A', module: 'P', minutes: 10, completed: true }, { id: 'b', label: 'B' }] }, { id: 'Q2', title: 'Two', tasks: [] }] });
    assert.equal(s.quests[0].focus, true); assert.equal(s.quests[1].focus, false);
    assert.deepEqual(s.quests[0].tasks, [{ id: 'a', label: 'A', module: 'P', minutes: 10, link: null, deadline: null, done: true }, { id: 'b', label: 'B', module: null, minutes: null, link: null, deadline: null, done: false }]);
    assert.equal(s.quests[0].open, 1); assert.equal(s.quests[0].done, 1);
});

// ---- the phone ----
test('phone: adds the quest with its tasks, XP from minutes, and does not put it in focus', async () => {
    const V = await phone({ activeQuestId: 'OLD', quests: [{ id: 'OLD', title: 'Old quest', category: 'main', status: 'active', tasks: [{ id: 'o1', label: 'Old task', xp: 5, completed: false }] }] });
    const [r] = V.applyOps([cleanOp(QUEST)], { src: 'claude' });
    assert.equal(r.ok, true, r.why);
    const q = V.state.quests.find(x => x.title === 'Learn to cook');
    assert.ok(q); assert.equal(q.category, 'main'); assert.equal(q.objective, 'Cook five dinners.'); assert.equal(q.status, 'active');
    assert.deepEqual(q.tasks.map(t => t.label), ['Buy a pan', 'Cook rice', 'Cook eggs']);
    assert.deepEqual(q.tasks.map(t => t.module), ['Get ready', 'First meals', 'First meals']);
    assert.equal(q.tasks[0].minutes, 20); assert.equal(q.tasks[0].xp, 20, 'Easy: 1 XP a minute');
    assert.equal(q.tasks[1].difficulty, 'Hard'); assert.ok(q.tasks[1].xp > 30, 'Hard is worth more than its minutes');
    assert.equal(q.tasks[2].minutes, 15, 'no minutes given: 15');
    assert.ok(q.tasks.every(t => t.completed === false));
    assert.equal(new Set(q.tasks.map(t => t.id)).size, 3);
    assert.equal(V.state.activeQuestId, 'OLD', 'the quest in focus does not change');
});
test('phone: focus: true puts the new quest in focus', async () => {
    const V = await phone();
    V.applyOps([cleanOp({ ...QUEST, focus: true })], { src: 'claude' });
    assert.equal(V.state.activeQuestId, V.state.quests[0].id);
});
test('phone: the same quest sent twice makes one quest, and two different quests get different ids', async () => {
    const V = await phone();
    const res = V.applyOps([cleanOp(QUEST), cleanOp({ ...QUEST, label: 'learn TO cook ' }), cleanOp({ ...QUEST, label: 'Learn finance' })], { src: 'claude' });
    assert.equal(res.map(r => r.ok).join(), 'true,false,true');
    assert.match(res[1].why, /already exists/);
    assert.equal(V.state.quests.length, 2);
    assert.notEqual(V.state.quests[0].id, V.state.quests[1].id);
    const ids = V.state.quests.flatMap(q => q.tasks.map(t => t.id));
    assert.equal(new Set(ids).size, ids.length, 'no two tasks share an id');
});
test('phone: adds a task to a quest by title, beside its part; refuses doubles and unknown quests', async () => {
    const V = await phone();
    V.applyOps([cleanOp(QUEST)], { src: 'claude' });
    const res = V.applyOps([
        cleanOp({ op: 'add', kind: 'quest-task', questTitle: 'learn to cook', label: 'Wash the pan', module: 'Get ready', minutes: 5 }),
        cleanOp({ op: 'add', kind: 'quest-task', questTitle: 'Learn to cook', label: 'Cook pasta' }),
        cleanOp({ op: 'add', kind: 'quest-task', questTitle: 'Learn to cook', label: 'cook RICE' }),
        cleanOp({ op: 'add', kind: 'quest-task', questTitle: 'No such quest', label: 'Anything' }),
    ], { src: 'claude' });
    assert.equal(res.map(r => r.ok).join(), 'true,true,false,false');
    assert.match(res[2].why, /already has a task/); assert.match(res[3].why, /Quest not found/);
    const q = V.state.quests[0];
    assert.deepEqual(q.tasks.map(t => t.label), ['Buy a pan', 'Wash the pan', 'Cook rice', 'Cook eggs', 'Cook pasta']);
    assert.equal(q.tasks[1].module, 'Get ready'); assert.equal(q.tasks[1].xp, 5);
    assert.equal(q.tasks[4].module, undefined);
    assert.equal(new Set(q.tasks.map(t => t.id)).size, 5);
});
test('phone: a new task opens a finished quest again, and the new task can then be ticked by the API', async () => {
    const V = await phone();
    V.applyOps([cleanOp({ op: 'add', kind: 'quest', label: 'Tiny', tasks: [{ label: 'Only task' }] })], { src: 'claude' });
    V.applyOps([{ op: 'complete', kind: 'quest-task', label: 'Only task' }], { src: 'claude' });
    assert.equal(V.state.quests[0].status, 'completed');
    V.applyOps([cleanOp({ op: 'add', kind: 'quest-task', questId: V.state.quests[0].id, label: 'One more' })], { src: 'claude' });
    assert.equal(V.state.quests[0].status, 'active'); assert.equal(V.state.quests[0].dateCompleted, null);
    const [r] = V.applyOps([{ op: 'complete', kind: 'quest-task', label: 'One more', questTitle: 'Tiny' }], { src: 'claude' });
    assert.equal(r.ok, true);
    assert.equal(V.state.quests[0].status, 'completed');
});
test('phone: adding a quest never changes XP already earned', async () => {
    const V = await phone();
    const before = JSON.stringify(V.getUser ? V.getUser() : null);
    V.applyOps([cleanOp(QUEST)], { src: 'claude' });
    assert.equal(JSON.stringify(V.getUser ? V.getUser() : null), before);
});

// ---- the PC tool ----
const DRAFT = `# Main quest: Learn to cook

Drafted for a test.

**Objective:** Cook five dinners
without a recipe.

## 1. Get ready
| Task | Minutes |
|---|---|
| Buy a pan | 20 |
| Sharpen the knife | 15 |

## 2. First meals
- Cook rice (30 min)
- Cook eggs

**Total:** 4 tasks.

## Reading
- A cook book: https://example.com/book
`;
test('tool: reads a quest draft (title, objective, parts, tables and lists) and skips the notes at the end', () => {
    const d = parseQuestDraft(DRAFT);
    assert.equal(d.label, 'Learn to cook'); assert.equal(d.category, 'main');
    assert.equal(d.objective, 'Cook five dinners without a recipe.');
    assert.deepEqual(d.tasks, [{ label: 'Buy a pan', minutes: 20, module: 'Get ready' }, { label: 'Sharpen the knife', minutes: 15, module: 'Get ready' },
        { label: 'Cook rice', minutes: 30, module: 'First meals' }, { label: 'Cook eggs', module: 'First meals' }]);
    assert.equal(parseQuestDraft('# Side quest: Tidy desk\n## Do it\n- Clear it').category, 'side');
});
test('tool: the change it builds passes the server\'s filter, and is not in focus unless asked', () => {
    const [op] = buildOps('add-quest', ['q.md'], {}, () => DRAFT);
    assert.equal(op.focus, undefined);
    const clean = cleanOp(op);
    assert.ok(clean); assert.equal(clean.tasks.length, 4); assert.equal(clean.category, 'main');
    assert.equal(buildOps('add-quest', ['q.md'], { focus: true, side: true }, () => DRAFT)[0].focus, true);
    assert.throws(() => questOp({ label: 'x', tasks: [] }), /no tasks/);
    assert.throws(() => buildOps('add-quest', [], {}), /Which file/);
});
test('tool: add-task, done and add build changes the server accepts', () => {
    const { flags, rest } = parseArgs(['add-task', '--quest', 'Learn to cook', '--label', 'Cook pasta', '--minutes', '25', '--module', 'First meals', '--dry-run']);
    assert.equal(flags['dry-run'], true);
    const [t] = buildOps(rest[0], rest.slice(1), flags);
    assert.deepEqual(cleanOp(t), { op: 'add', kind: 'quest-task', label: 'Cook pasta', questTitle: 'Learn to cook', module: 'First meals', minutes: 25 });
    assert.deepEqual(buildOps('done', [], { label: 'Cook pasta', quest: 'Learn to cook' })[0], { op: 'complete', kind: 'quest-task', label: 'Cook pasta', questTitle: 'Learn to cook' });
    assert.ok(cleanOp(buildOps('add', ['todo', 'Call the bank'], { minutes: '10' })[0]));
    assert.throws(() => buildOps('add-task', [], { label: 'x' }), /--quest/);
    assert.throws(() => buildOps('delete-all', [], {}), /Unknown command/);
});
test('tool: the key is never read from a command line or kept in the project', () => {
    const src = readFileSync(new URL('../tools/bb-api.mjs', import.meta.url), 'utf8');
    assert.doesNotMatch(src, /flags\.key|--key/);
    assert.match(src, /process\.env\.APPDATA/);
});

// Dec 4 2026 (Craft): a due date from Claude is YYYY-MM-DD or nothing (any text used to be accepted).
test('cleanOp drops a due date that is not YYYY-MM-DD', async () => {
    const { cleanOp } = await import('../netlify/lib/inbox.mjs');
    assert.equal(cleanOp({ op: 'add', kind: 'todo', label: 'x', dueDate: '2026-12-09' }).dueDate, '2026-12-09');
    assert.equal(cleanOp({ op: 'add', kind: 'todo', label: 'x', dueDate: 'next tuesday' }).dueDate, undefined);
    assert.equal('dueDate' in cleanOp({ op: 'update', kind: 'todo', id: 'a', fields: { dueDate: 'soon' } }).fields, false);
    assert.equal(cleanOp({ op: 'update', kind: 'todo', id: 'a', fields: { dueDate: '2026-12-09' } }).fields.dueDate, '2026-12-09');
});
