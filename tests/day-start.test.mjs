// "My day starts at" (Dec 7 2026, Craft): a night shift that ends at 7 AM should not be split by midnight.
// Default 12 AM changes nothing; with a 7 AM start, 12 AM to 6:59 AM still counts as the day before.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { dayIn } from '../netlify/functions/api.mjs';

function harness(state, now) {
    const save = { schemaVersion: 8, user: { name: 'T', level: 1 }, quests: [], dailyTasks: [], habits: [], todos: [], hive: { bees: [], tickets: 0, vitalsAt: Date.now() }, onboarding: { stage: 'done' }, ...state };
    const data = new Map([['bizzybee_user_data', JSON.stringify(save)]]);
    const localStorage = { getItem: k => data.get(k) ?? null, setItem: (k, v) => data.set(k, String(v)), removeItem: k => data.delete(k) };
    const clock = { now };
    class FakeDate extends Date { constructor(...a) { if (a.length) super(...a); else super(clock.now.getTime()); } static now() { return clock.now.getTime(); } }
    const context = vm.createContext({ localStorage, console: { log() {}, error() {} }, Event, Date: FakeDate,
        window: { location: { pathname: '/' }, dispatchEvent() {} }, fetch: async () => ({ ok: false }) });
    vm.runInContext(readFileSync(new URL('../src/core/db.js', import.meta.url), 'utf8') + '\nglobalThis.vault = Vault; globalThis.todayISO = todayISO; globalThis.localDayOf = localDayOf; globalThis.habitPeriodStartISO = habitPeriodStartISO;', context);
    return Object.assign(context.vault, { ctx: context, clock });
}
const at = (h, m = 0) => new Date(2026, 11, 8, h, m);   // Tue Dec 8 2026, local time

test('day start: with no setting the day rolls over at midnight, as before', async () => {
    const v = harness({}, at(3));
    await v.init();
    assert.equal(v.ctx.todayISO(), '2026-12-08');
    assert.equal(harness({ dayStartHour: 0 }, at(0, 1)).ctx.todayISO(), '2026-12-08');
});

test('day start: a 7 AM start keeps the early morning on the day before', async () => {
    const v = harness({ dayStartHour: 7 }, at(3));
    await v.init();
    assert.equal(v.ctx.todayISO(), '2026-12-07');
    v.clock.now = at(6, 59); assert.equal(v.ctx.todayISO(), '2026-12-07');
    v.clock.now = at(7, 0); assert.equal(v.ctx.todayISO(), '2026-12-08');
    v.clock.now = at(23, 30); assert.equal(v.ctx.todayISO(), '2026-12-08');
});

test('day start: a Daily finished at 3 AM counts for the day that began the evening before', async () => {
    const v = harness({ dayStartHour: 7, dailyTasks: [{ id: 'd1', label: 'Quiet time', difficulty: 'Easy', minutes: 15, xp: 15, repeats: 'daily', completedDates: [] }] }, at(3));
    await v.init();
    v.toggleDailyTask('d1');
    assert.equal(JSON.stringify(v.state.dailyTasks[0].completedDates), '["2026-12-07"]');   // (JSON: the array comes from the test sandbox)
});

test('day start: stored moments (quest tasks) map to the same day; plain dates are left alone', async () => {
    const v = harness({ dayStartHour: 7 }, at(12));
    await v.init();
    assert.equal(v.ctx.localDayOf(at(3, 30).toISOString()), '2026-12-07');
    assert.equal(v.ctx.localDayOf(at(8, 0).toISOString()), '2026-12-08');
    assert.equal(v.ctx.localDayOf('2026-12-08'), '2026-12-08');
    assert.equal(harness({}, at(12)).ctx.localDayOf(at(3, 30).toISOString()), '2026-12-08');   // default unchanged
});

test('day start: habit counters follow the same day', async () => {
    const v = harness({ dayStartHour: 7 }, at(3));
    await v.init();
    assert.equal(v.ctx.habitPeriodStartISO('daily'), '2026-12-07');
});

test('day start: a bad value is ignored and the day stays at midnight', async () => {
    for (const bad of ['abc', -3, null, NaN]) { const v = harness({ dayStartHour: bad }, at(3)); await v.init(); assert.equal(v.ctx.todayISO(), '2026-12-08'); }
    const big = harness({ dayStartHour: 99 }, at(11)); await big.init();
    assert.equal(big.ctx.todayISO(), '2026-12-07');   // capped at noon, so 11 AM still belongs to the day before
});

test('day start: the Claude API counts today the same way', () => {
    const now = new Date('2026-12-08T03:00:00Z');
    assert.equal(dayIn('UTC', now), '2026-12-08');
    assert.equal(dayIn('UTC', now, 0), '2026-12-08');
    assert.equal(dayIn('UTC', now, 7), '2026-12-07');
    assert.equal(dayIn('UTC', new Date('2026-12-08T07:00:00Z'), 7), '2026-12-08');
    assert.equal(dayIn('America/New_York', new Date('2026-12-08T10:00:00Z'), 7), '2026-12-07');   // 5 AM in New York is before a 7 AM start
    assert.equal(dayIn('America/New_York', new Date('2026-12-08T12:30:00Z'), 7), '2026-12-08');   // 7:30 AM there
});
