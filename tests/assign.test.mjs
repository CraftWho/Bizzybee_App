// Assign (Nov 30 2026, Craft): one button on every comb row. It lists only what the bee can do right now:
// its job, Rest, the Cafeteria, the Play Yard, a Nursery bed. And the bee row shows five labeled bars
// that all start full and go down (Fatigue is shown as 100 minus fatigue).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const life = (o = {}) => ({ health: 100, stamina: 100, fullness: 80, happiness: 70, fatigue: 0, bornAt: '2026-10-01', faintedAt: null, royalJelly: false, birthTrait: null, ...o });
const bee = (id, talent, extra = {}) => ({ id, name: id, rarity: 'Common', class: null, sex: 'f', talent, obtainedAt: '2026-10-05T00:00:00Z', stats: { level: 1, hp: 30, offense: 10, defense: 10, speed: 10, power: 10 }, element: 'fire', dexNumber: 1, weight: 1, ...extra, life: life(extra.life) });
async function harness(bees, { level = 5, honey = 5 } = {}) {
    const save = { schemaVersion: 8, user: { name: 'T', level }, quests: [], hive: { bees, tickets: 0, honey, vitalsAt: Date.now(), newJobsV1: true, talentJobsV1: true } };
    const data = new Map([['bizzybee_user_data', JSON.stringify(save)]]);
    const localStorage = { getItem: k => data.get(k) ?? null, setItem: (k, v) => data.set(k, String(v)), removeItem: k => data.delete(k) };
    const context = vm.createContext({ localStorage, console: { log() {}, error() {} }, Event,
        window: { location: { pathname: '/' }, dispatchEvent() {} }, fetch: async () => ({ ok: false }) });
    vm.runInContext(readFileSync(new URL('../src/core/db.js', import.meta.url), 'utf8') + '\nglobalThis.vault = Vault; Math.random = () => 0.99;', context);
    const v = context.vault;
    v.getUser = () => ({ level });
    await v.init();
    v.tendSoon = () => {};   // no auto moves: these tests check the button, one step at a time
    v.state.hive.honey = honey;
    return v;
}
const ids = (v, id) => v.assignOptions(id).map(o => o.id).join();
const get = (v, id) => v.getHiveBees().find(b => b.id === id);

test('assign: a working bee can rest, eat or play, and its own job is not listed', async () => {
    const v = await harness([bee('w', 'honeymaker', { class: 'honeymaker' })]);
    assert.equal(ids(v, 'w'), 'rest,cafe,play');
});

test('assign: full, or no stored honey, hides the Cafeteria; a hurt bee gets the Nursery only with a free bed', async () => {
    const v = await harness([bee('full', 'honeymaker', { class: 'honeymaker', life: { fullness: 100 } }), bee('hurt', 'collector', { class: 'collector', life: { health: 40 } })]);
    assert.equal(ids(v, 'full'), 'rest,play');
    assert.equal(ids(v, 'hurt'), 'nursery,rest,cafe,play');
    v.state.hive.honey = 0;
    assert.equal(ids(v, 'hurt'), 'nursery,rest,play');
    v.nurseryBeds = () => ({ used: 1, total: 1, free: 0 });
    assert.equal(ids(v, 'hurt'), 'rest,play');
});

test('assign: Rest remembers the job, and the job option sends the bee back', async () => {
    const v = await harness([bee('w', 'honeymaker', { class: 'honeymaker' })]);
    assert.equal(v.assignBee('w', 'rest').ok, true);
    assert.equal(get(v, 'w').class, null);
    assert.equal(get(v, 'w').life.restFrom, 'honeymaker');
    const o = v.assignOptions('w');
    assert.equal(o.map(x => x.id).join(), 'job,cafe,play');   // already resting: no Rest
    assert.equal(o[0].job, 'honeymaker');
    assert.equal(o[0].back, true);
    assert.equal(v.assignBee('w', 'job').ok, true);
    assert.equal(get(v, 'w').class, 'honeymaker');
    assert.equal(v.assignBee('w', 'job').ok, false);   // not on the list any more
});

test('assign: a bee with no job is only offered the job it was born for, and only while there is room', async () => {
    const v = await harness([bee('n', 'collector')]);
    const o = v.assignOptions('n');
    assert.equal(o[0].id, 'job');
    assert.equal(o[0].job, 'collector');
    assert.equal(o.filter(x => x.id === 'job').length, 1);
    v.jobSlots = () => 0;   // the job is full
    assert.equal(ids(v, 'n'), 'rest,cafe,play');
    v.jobSlots = () => 3;
    v.hiveOpenJobs = () => ['nurse'];   // the job is not open yet
    assert.equal(ids(v, 'n'), 'rest,cafe,play');
});

test('assign: Play Yard starts a play break, keeps the job waiting, and is then off the list', async () => {
    const v = await harness([bee('w', 'honeymaker', { class: 'honeymaker', life: { happiness: 20 } })]);
    const r = v.assignBee('w', 'play');
    assert.equal(r.ok, true);
    const b = get(v, 'w');
    assert.equal(b.class, null);
    assert.equal(b.life.restFrom, 'honeymaker');
    assert.equal(b.life.playFor, 'happy');
    assert.ok(Date.parse(b.life.playUntil) > Date.now());
    assert.equal(ids(v, 'w'), 'job,rest,cafe');
    assert.equal(v.assignBee('w', 'rest').ok, true);   // resting ends the play break
    assert.equal(get(v, 'w').life.playUntil, undefined);
    assert.equal(get(v, 'w').life.restFrom, 'honeymaker');
});

test('assign: the Cafeteria feeds the bee and uses stored honey', async () => {
    const v = await harness([bee('w', 'honeymaker', { class: 'honeymaker', life: { fullness: 30 } })], { honey: 3 });
    assert.equal(v.assignBee('w', 'cafe').ok, true);
    assert.ok(get(v, 'w').life.fullness > 30);
    assert.equal(v.state.hive.honey, 2);
    assert.equal(get(v, 'w').class, 'honeymaker');   // a meal does not cost the job
});

test('assign: fainted bees, eggs and bees in a Nursery bed have nothing to pick', async () => {
    const v = await harness([bee('f', 'nurse', { life: { faintedAt: '2026-11-01T00:00:00Z' } }), bee('bed', 'nurse', { life: { nursery: true, health: 40 } })]);
    assert.equal(ids(v, 'f'), '');
    assert.equal(ids(v, 'bed'), '');
    assert.equal(v.assignBee('f', 'rest').ok, false);
    assert.equal(ids(v, 'nobody'), '');
});

test('bee row: five named bars, Fatigue shown as 100 minus fatigue, red under 40, one Assign button', () => {
    const context = vm.createContext({ beeJobScore: () => 12, BEE_CLASSES: { nurse: { icon: '🥚', label: 'Nurse Bee' } }, beeFeeling: () => ({ face: '🙂', why: '' }), CAFE: { below: 40 }, RESCUE_BELOW: 60 });
    vm.runInContext(readFileSync(new URL('../src/core/ui/worker-card/worker-card.js', import.meta.url), 'utf8') + '\nglobalThis.WC = WorkerCard;', context);
    const html = context.WC.html({ id: 'a', name: 'Echo', rarity: 'Common', class: 'nurse', talent: 'nurse', life: { health: 100, stamina: 37, fatigue: 5.4, fullness: 83, happiness: 26 } }, { action: 'assign', label: 'Assign' });
    const stats = [...html.matchAll(/<span class="wk-stat( low)?">.*?<span>(\w+)<\/span><i style="--v:(\d+)%[^>]*><\/i><b>(\d+)<\/b>/g)].map(m => `${m[2]} ${m[4]}${m[1] ? ' low' : ''}`);
    assert.equal(stats.join(), 'Health 100,Stamina 37 low,Fatigue 95,Fullness 83,Happiness 26 low');
    assert.match(html, /data-wk="assign"[^>]*>Assign<\/button>/);
});

test('combs: every row button is Assign (Revive stays for a fainted bee)', () => {
    const src = readFileSync(new URL('../src/features/hive-mind/hive-mind-life.js', import.meta.url), 'utf8');
    const actions = new Set([...src.matchAll(/action: '(\w+)'/g)].map(m => m[1]));
    assert.equal([...actions].sort().join(), 'assign,revive');
});
