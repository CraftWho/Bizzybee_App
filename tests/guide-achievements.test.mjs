// Guide achievements (Nov 28 2026, Craft): reading the Guide and finishing tutorials pays once,
// later reading steps stay a secret, and the "read everything" one gives the Scholar title.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

function harness(extra = {}) {
    const save = Object.assign({ schemaVersion: 8, user: { name: 'T' }, quests: [], hive: { bees: [], tickets: 0 }, onboarding: { stage: 'done' } }, extra);
    const data = new Map([['bizzybee_user_data', JSON.stringify(save)]]);
    const localStorage = { getItem: k => data.get(k) ?? null, setItem: (k, v) => data.set(k, String(v)), removeItem: k => data.delete(k) };
    const context = vm.createContext({ localStorage, console: { log() {}, error() {} }, Event,
        window: { location: { pathname: '/' }, dispatchEvent() {} }, fetch: async () => ({ ok: false }) });
    vm.runInContext(readFileSync(new URL('../src/core/db.js', import.meta.url), 'utf8') + '\nglobalThis.vault = Vault;', context);
    return context.vault;
}
// 60 entries: 20 in "Tasks", 37 in "Bees", 3 in "Tiny" (too small for its own achievement).
const GUIDE = Array.from({ length: 60 }, (_, i) => ({ id: `g-${i}`, cat: i < 20 ? 'Tasks' : i < 57 ? 'Bees' : 'Tiny' }));
const ids = (n) => GUIDE.slice(0, n).map(g => g.id);
const TUTS = { done: 1, total: 3 };

test('guide achievements: later reading steps are a secret, small topics have none', async () => {
    const v = harness();
    await v.init();
    const list = v.guideAchievementList(GUIDE, TUTS);
    const by = (id) => list.find(a => a.id === id);
    assert.equal(by('read-10').need, 10);
    assert.deepEqual({ ...by('read-50') }, { id: 'read-50', secret: true });
    assert.deepEqual({ ...by('read-all') }, { id: 'read-all', secret: true });
    assert.equal(by('read-100'), undefined);   // the Guide here has fewer than 100 entries
    assert.equal(by('cat-tasks').need, 20);
    assert.equal(by('cat-bees').reward.pollen, 1);
    assert.equal(by('cat-tiny'), undefined);
    assert.equal(by('tutorials-all').have, 1);
    assert.equal(v.guideAchievementsWaiting(GUIDE, TUTS), 0);
});

test('guide achievements: reading counts once, a claim pays once and opens the next step', async () => {
    const v = harness();
    await v.init();
    assert.equal(v.markGuideRead(ids(10)), 10);
    assert.equal(v.markGuideRead(ids(10)), 0);
    assert.equal(v.markGuideRead(['Not An Id!']), 0);
    assert.equal(v.guideAchievementsWaiting(GUIDE, TUTS), 1);
    assert.equal(v.claimGuideAchievement('cat-tasks', GUIDE, TUTS).ok, false);   // 10 of 20
    assert.equal(v.claimGuideAchievement('read-50', GUIDE, TUTS).ok, false);     // still a secret
    const coins = v.getCoins();
    const r = v.claimGuideAchievement('read-10', GUIDE, TUTS);
    assert.equal(r.ok, true);
    assert.equal(v.getCoins() - coins, 25);
    assert.equal(v.claimGuideAchievement('read-10', GUIDE, TUTS).already, true);
    assert.equal(v.getCoins() - coins, 25);
    const next = v.guideAchievementList(GUIDE, TUTS).find(a => a.id === 'read-50');
    assert.equal(next.secret, undefined);
    assert.equal(next.have, 10);
});

test('guide achievements: reading everything gives a ticket and the Scholar title', async () => {
    const v = harness();
    await v.init();
    v.markGuideRead(ids(60));
    assert.equal(v.getTitles().all.find(t => t.id === 'scholar').earned, false);
    assert.equal(v.claimGuideAchievement('read-10', GUIDE, TUTS).ok, true);
    assert.equal(v.claimGuideAchievement('read-50', GUIDE, TUTS).ok, true);
    const tickets = v.getTicketCount();
    assert.equal(v.claimGuideAchievement('read-all', GUIDE, TUTS).ok, true);
    assert.equal(v.getTicketCount() - tickets, 1);
    const t = v.getTitles().all.find(x => x.id === 'scholar');
    assert.equal(t.earned, true);
    assert.equal(t.name, 'Scholar');
    assert.ok(v.wearTitle('scholar'));
    // Tutorials: not claimable until all are done.
    assert.equal(v.claimGuideAchievement('tutorials-all', GUIDE, TUTS).ok, false);
    assert.equal(v.claimGuideAchievement('tutorials-all', GUIDE, { done: 3, total: 3 }).ok, true);
});
