// Dec 5 2026 (Craft): the Claude API can also set tags, steps (checklist), repeat schedule, reminders, due time, habit reset counter,
// quest task links, and delete a quest task. Two layers: the server filter and the phone.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { cleanOp } from '../netlify/lib/inbox.mjs';
import { summarize } from '../netlify/functions/api.mjs';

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

const list = (a) => Array.from(a);   // the phone runs in its own realm: copy arrays before comparing

// ---- the server ----
test('server: tags are cleaned; steps and reminders take plain text', () => {
    const o = cleanOp({ op: 'add', kind: 'todo', label: 'Plan', tags: ['#Health', 'health', ' cook ', 5], checklist: ['Find pan', { text: 'Buy rice', done: true }], reminders: ['18:30', '18:30', '07:05'], dueDate: '2026-12-09', dueTime: '17:00' });
    assert.deepEqual(o.tags, ['Health', 'health', 'cook', '5']);
    assert.deepEqual(o.checklist, [{ text: 'Find pan', done: false }, { text: 'Buy rice', done: true }]);
    assert.deepEqual(o.reminders, ['18:30', '07:05']);
    assert.equal(o.dueTime, '17:00');
});
test('server: a bad shape refuses the whole change', () => {
    const bad = (x) => cleanOp({ op: 'add', kind: 'daily', label: 'Stretch', ...x });
    assert.equal(bad({ reminders: ['25:99'] }), null);
    assert.equal(bad({ reminders: ['1', '2', '3', '4', '5', '6'].map((_, i) => `0${i}:00`) }), null, 'at most 5');
    assert.equal(bad({ repeats: { type: 'weekly' } }), null, 'weekly needs days');
    assert.equal(bad({ repeats: { type: 'yearly' } }), null);
    assert.equal(bad({ repeats: { type: 'daily', every: 0 } }), null);
    assert.equal(bad({ repeats: { type: 'weekly', daysOfWeek: [7] } }), null);
    assert.equal(bad({ startDate: 'tomorrow' }), null);
    assert.equal(bad({ checklist: [''] }), null);
    assert.equal(bad({ checklist: 'a' }), null);
    assert.equal(bad({ tags: 'a' }), null);
    assert.deepEqual(bad({ repeats: { type: 'weekly', daysOfWeek: [3, 1, 3] }, startDate: '2026-12-07' }).repeats, { type: 'weekly', every: 1, daysOfWeek: [1, 3] });
});
test('server: each field only fits the kinds it belongs to', () => {
    assert.equal(cleanOp({ op: 'add', kind: 'habit', label: 'x', checklist: ['a'] }), null);
    assert.equal(cleanOp({ op: 'add', kind: 'habit', label: 'x', reminders: ['08:00'] }), null);
    assert.equal(cleanOp({ op: 'add', kind: 'todo', label: 'x', repeats: { type: 'daily' } }), null);
    assert.equal(cleanOp({ op: 'add', kind: 'daily', label: 'x', resetCounter: 'weekly' }), null);
    assert.equal(cleanOp({ op: 'add', kind: 'daily', label: 'x', dueTime: '09:00' }), null);
    assert.equal(cleanOp({ op: 'add', kind: 'todo', label: 'x', link: 'https://a.com' }), null);
    assert.equal(cleanOp({ op: 'add', kind: 'habit', label: 'x', resetCounter: 'hourly' }), null);
    assert.equal(cleanOp({ op: 'add', kind: 'habit', label: 'x', resetCounter: 'weekly', tags: ['a'] }).resetCounter, 'weekly');
    assert.equal(cleanOp({ op: 'update', kind: 'habit', id: 'h', fields: { checklist: ['a'] } }), null);
});
test('server: links must be web links; a quest and its tasks take them', () => {
    const t = (link) => cleanOp({ op: 'add', kind: 'quest-task', questTitle: 'Q', label: 'L', link });
    assert.equal(t('javascript:alert(1)'), null); assert.equal(t('ftp://x'), null);
    assert.equal(t('https://example.com/a').link, 'https://example.com/a');
    assert.equal(cleanOp({ op: 'add', kind: 'quest', label: 'Q', tags: ['#cook'], tasks: [{ label: 'a', link: 'https://example.com' }, { label: 'b' }] }).tasks[0].link, 'https://example.com');
    assert.equal(cleanOp({ op: 'add', kind: 'quest', label: 'Q', tasks: [{ label: 'a', link: 'nope' }] }), null);
    assert.deepEqual(cleanOp({ op: 'add', kind: 'quest', label: 'Q', tags: ['#cook'], tasks: [{ label: 'a' }] }).tags, ['cook']);
    assert.equal(cleanOp({ op: 'update', kind: 'quest-task', questTitle: 'Q', label: 'L', fields: { link: '' } }).fields.link, '', 'empty clears the link');
});
test('server: deleting a quest task must name its quest; a whole quest still cannot be removed', () => {
    assert.equal(cleanOp({ op: 'remove', kind: 'quest-task', label: 'Cook rice' }), null);
    assert.ok(cleanOp({ op: 'remove', kind: 'quest-task', questTitle: 'Learn to cook', label: 'Cook rice' }));
    assert.equal(cleanOp({ op: 'remove', kind: 'quest', label: 'Learn to cook' }), null);
});

// ---- the phone ----
test('phone: a daily with a weekly repeat, steps, reminders and tags', async () => {
    const V = await phone();
    const [r] = V.applyOps([cleanOp({ op: 'add', kind: 'daily', label: 'Stretch', tags: ['health'], checklist: ['Neck', 'Back'], reminders: ['07:30'], repeats: { type: 'weekly', daysOfWeek: [1, 3, 5] }, startDate: '2026-12-07' })], { src: 'claude' });
    assert.equal(r.ok, true, r.why);
    const d = V.state.dailyTasks[0];
    assert.equal(d.repeats.type, 'weekly'); assert.equal(list(d.repeats.daysOfWeek).join(), '1,3,5'); assert.equal(d.startDate, '2026-12-07');
    assert.equal(list(d.tags).join(), 'health');
    assert.equal(list(d.checklist).map(c => c.text).join(), 'Neck,Back'); assert.ok(d.checklist.every(c => c.id && c.done === false));
    assert.equal(list(d.reminders).map(x => x.time).join(), '07:30'); assert.ok(d.reminders[0].id);
});
test('phone: a To-Do with steps, a due time and a reminder; a habit with a weekly counter', async () => {
    const V = await phone();
    const res = V.applyOps([cleanOp({ op: 'add', kind: 'todo', label: 'Plan', dueDate: '2026-12-09', dueTime: '17:00', checklist: ['A'], reminders: ['16:00'], tags: ['x'] }),
        cleanOp({ op: 'add', kind: 'habit', label: 'Water', resetCounter: 'weekly', tags: ['health'] })], { src: 'claude' });
    assert.ok(res.every(r => r.ok), JSON.stringify(res.map(r => r.why)));
    assert.equal(V.state.todos[0].dueTime, '17:00'); assert.equal(V.state.todos[0].checklist.length, 1); assert.equal(V.state.todos[0].reminders[0].time, '16:00');
    assert.equal(V.state.habits[0].resetCounter, 'weekly'); assert.equal(list(V.state.habits[0].tags).join(), 'health');
});
test('phone: editing steps keeps what is already ticked; clearing works; reminders and counters change', async () => {
    const V = await phone({ todos: [{ id: 't1', label: 'Plan', xp: 15, difficulty: 'Easy', minutes: 15, notes: '', completed: false, tags: ['a'], checklist: [{ id: 'c1', text: 'A', done: true }, { id: 'c2', text: 'B', done: false }], reminders: [{ id: 'r1', time: '16:00' }] }],
        habits: [{ id: 'h1', label: 'Water', xp: 15, difficulty: 'Easy', minutes: 15, positive: true, negative: false, resetCounter: 'daily', history: [] }] });
    const res = V.applyOps([
        cleanOp({ op: 'update', kind: 'todo', id: 't1', fields: { checklist: ['A', 'C'], reminders: ['16:00', '18:00'] } }),
        cleanOp({ op: 'update', kind: 'habit', id: 'h1', fields: { resetCounter: 'monthly', tags: ['health'] } })], { src: 'claude' });
    assert.ok(res.every(r => r.ok), JSON.stringify(res.map(r => r.why)));
    const t = V.state.todos[0];
    assert.equal(list(t.checklist).map(c => `${c.text}:${c.done}`).join(), 'A:true,C:false', 'A stays ticked');
    assert.equal(list(t.reminders).map(r => r.time).join(), '16:00,18:00'); assert.equal(t.reminders[0].id, 'r1', 'the same time keeps its id');
    assert.equal(V.state.habits[0].resetCounter, 'monthly');
    V.applyOps([cleanOp({ op: 'update', kind: 'todo', id: 't1', fields: { checklist: [], reminders: [], tags: [] } })], { src: 'claude' });
    assert.equal(V.state.todos[0].checklist.length + V.state.todos[0].reminders.length + V.state.todos[0].tags.length, 0);
    assert.equal(V.state.todos[0].xp, 15, 'XP does not change');
});
test('phone: a quest with task links and tags; a task link can be changed and cleared', async () => {
    const V = await phone();
    const [r] = V.applyOps([cleanOp({ op: 'add', kind: 'quest', label: 'Cook', tags: ['cook'], tasks: [{ label: 'a', link: 'https://example.com/a' }, { label: 'b' }] })], { src: 'claude' });
    assert.equal(r.ok, true, r.why);
    const q = V.state.quests[0];
    assert.equal(list(q.tags).join(), 'cook'); assert.equal(q.tasks[0].link, 'https://example.com/a'); assert.equal(q.tasks[1].link, null);
    V.applyOps([cleanOp({ op: 'add', kind: 'quest-task', questTitle: 'Cook', label: 'c', link: 'https://example.com/c' })], { src: 'claude' });
    assert.equal(q.tasks[2].link, 'https://example.com/c');
    V.applyOps([cleanOp({ op: 'update', kind: 'quest-task', questTitle: 'Cook', label: 'b', fields: { link: 'https://example.com/b' } })], { src: 'claude' });
    assert.equal(q.tasks[1].link, 'https://example.com/b');
    V.applyOps([cleanOp({ op: 'update', kind: 'quest-task', questTitle: 'Cook', label: 'b', fields: { link: '' } })], { src: 'claude' });
    assert.equal(q.tasks[1].link, null);
});
test('phone: a quest task can be deleted, but never the last one', async () => {
    const V = await phone(Q());
    const [a] = V.applyOps([cleanOp({ op: 'remove', kind: 'quest-task', questId: 'Q1', id: 'q1-b' })], { src: 'claude' });
    assert.equal(a.ok, true, a.why);
    assert.equal(V.state.quests[0].tasks.map(t => t.id).join(), 'q1-a,q1-c');
    const [b] = V.applyOps([cleanOp({ op: 'remove', kind: 'quest-task', questId: 'Q2', id: 'q2-a' })], { src: 'claude' });
    assert.equal(b.ok, false); assert.match(b.why, /at least one task/);
    assert.equal(V.state.quests[1].tasks.length, 1);
});
test('server: the summary shows tags, steps, repeats, reminders, reset counter and task links', () => {
    const s = summarize({ dailyTasks: [{ id: 'd', label: 'D', tags: ['t'], checklist: [{ text: 'a', done: true }], reminders: [{ time: '07:00' }], repeats: { type: 'daily', every: 1, daysOfWeek: [] }, startDate: '2026-12-01', completedDates: [] }],
        habits: [{ id: 'h', label: 'H', resetCounter: 'weekly' }], quests: [{ id: 'Q', title: 'Q', tasks: [{ id: 'a', label: 'A', link: 'https://x.com' }] }] });
    assert.deepEqual(s.dailies[0].tags, ['t']); assert.deepEqual(s.dailies[0].checklist, [{ text: 'a', done: true }]); assert.deepEqual(s.dailies[0].reminders, ['07:00']);
    assert.equal(s.dailies[0].repeats.type, 'daily'); assert.equal(s.habits[0].resetCounter, 'weekly'); assert.equal(s.quests[0].tasks[0].link, 'https://x.com');
});

// ---- a quest task's own deadline (Dec 5 2026, Craft) ----
test('server: a task deadline is a day, only on quest tasks; empty clears it', () => {
    assert.equal(cleanOp({ op: 'add', kind: 'quest-task', questTitle: 'Q', label: 'L', deadline: '2026-12-20' }).deadline, '2026-12-20');
    assert.equal(cleanOp({ op: 'add', kind: 'quest-task', questTitle: 'Q', label: 'L', deadline: 'soon' }), null);
    assert.equal(cleanOp({ op: 'add', kind: 'todo', label: 'L', deadline: '2026-12-20' }), null, 'a To-Do has dueDate, not deadline');
    assert.equal(cleanOp({ op: 'update', kind: 'quest-task', questTitle: 'Q', label: 'L', fields: { deadline: '' } }).fields.deadline, '');
    assert.equal(cleanOp({ op: 'add', kind: 'quest', label: 'Q', deadline: '2027-01-31', tasks: [{ label: 'a', deadline: '2026-12-20' }, { label: 'b' }] }).tasks[0].deadline, '2026-12-20');
    assert.equal(cleanOp({ op: 'add', kind: 'quest', label: 'Q', tasks: [{ label: 'a', deadline: '12/20' }] }), null);
});
test('phone: task deadlines on a new quest, a new task, an edit and a clear (the quest keeps its own deadline)', async () => {
    const V = await phone();
    const [r] = V.applyOps([cleanOp({ op: 'add', kind: 'quest', label: 'Cook', deadline: '2027-01-31', tasks: [{ label: 'a', deadline: '2026-12-20' }, { label: 'b' }] })], { src: 'claude' });
    assert.equal(r.ok, true, r.why);
    const q = V.state.quests[0];
    assert.equal(q.deadline, '2027-01-31'); assert.equal(q.tasks[0].deadline, '2026-12-20'); assert.equal(q.tasks[1].deadline, undefined);
    V.applyOps([cleanOp({ op: 'add', kind: 'quest-task', questTitle: 'Cook', label: 'c', deadline: '2026-12-22' })], { src: 'claude' });
    assert.equal(q.tasks[2].deadline, '2026-12-22');
    V.applyOps([cleanOp({ op: 'update', kind: 'quest-task', questTitle: 'Cook', label: 'b', fields: { deadline: '2026-12-25' } })], { src: 'claude' });
    assert.equal(q.tasks[1].deadline, '2026-12-25');
    V.applyOps([cleanOp({ op: 'update', kind: 'quest-task', questTitle: 'Cook', label: 'b', fields: { deadline: '' } })], { src: 'claude' });
    assert.equal(q.tasks[1].deadline, undefined);
});
test('phone: the quest form keeps a task deadline, and a row that does not mention it keeps what it had', async () => {
    const V = await phone(Q());
    const q = V.state.quests[0];
    V.saveQuestForm('Q1', { title: q.title, category: 'main', tasks: q.tasks.map((t, i) => ({ id: t.id, label: t.label, difficulty: t.difficulty, xp: t.xp, minutes: t.minutes, module: t.module, ...(i === 0 ? { deadline: '2026-12-30' } : {}) })) });
    assert.equal(V.state.quests[0].tasks[0].deadline, '2026-12-30');
    V.saveQuestForm('Q1', { title: q.title, category: 'main', tasks: V.state.quests[0].tasks.map(t => ({ id: t.id, label: t.label, difficulty: t.difficulty, xp: t.xp, minutes: t.minutes, module: t.module })) });
    assert.equal(V.state.quests[0].tasks[0].deadline, '2026-12-30', 'no deadline key: unchanged');
    V.saveQuestForm('Q1', { title: q.title, category: 'main', tasks: V.state.quests[0].tasks.map(t => ({ id: t.id, label: t.label, difficulty: t.difficulty, xp: t.xp, minutes: t.minutes, module: t.module, deadline: null })) });
    assert.equal(V.state.quests[0].tasks[0].deadline, undefined, 'deadline: null clears it');
});
test('app: the task form has a date pill and the task row shows the finish-by day', () => {
    const form = readFileSync(new URL('../src/features/quests/create-quest.js', import.meta.url), 'utf8');
    assert.match(form, /deadline: i\.deadline \|\| null/);
    assert.match(form, /extraHTML: \(item\) => datePill\(item\) \+ difficultyPill\(item\)/);
    const row = readFileSync(new URL('../src/features/quests/quest-common.js', import.meta.url), 'utf8');
    assert.match(row, /qt-due\$\{task\.deadline < todayISO\(\) \? ' late' : ''\}/);
});
