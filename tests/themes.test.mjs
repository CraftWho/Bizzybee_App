// Themes (Nov 28 2026, Craft): holiday looks turn on by themselves on their local day, one switch turns
// them off, and a holiday look can never be saved as the pick.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

function harness({ day = null, pick = null } = {}) {
    const data = new Map();
    if (day) data.set('bizzybee_dev_day', day);
    if (pick) data.set('bizzybee_theme', pick);
    const html = { dataset: {} };
    const document = { documentElement: html, body: null, currentScript: null, visibilityState: 'visible',
        querySelectorAll: () => [], querySelector: () => null, addEventListener() {} };
    const context = vm.createContext({ document, console,
        localStorage: { getItem: k => data.get(k) ?? null, setItem: (k, v) => data.set(k, String(v)), removeItem: k => data.delete(k) },
        window: { addEventListener() {}, dispatchEvent() {} }, CustomEvent: class { constructor(t, o) { this.type = t; Object.assign(this, o); } } });
    vm.runInContext(readFileSync(new URL('../src/core/ui/themes/themes.js', import.meta.url), 'utf8') + '\nglobalThis.T = Themes;', context);
    return { T: context.T, html, data };
}

test('themes: Halloween on Oct 31, Thanksgiving on the 4th Thursday of November, BizzyBee the rest', () => {
    const on = (day) => harness({ day }).T.current();
    assert.equal(on('2026-10-31'), 'halloween');
    assert.equal(on('2026-11-26'), 'thanksgiving');   // 4th Thursday, 2026
    assert.equal(on('2027-11-25'), 'thanksgiving');   // 4th Thursday, 2027
    assert.equal(on('2028-11-23'), 'thanksgiving');   // 4th Thursday, 2028
    assert.equal(on('2026-11-19'), 'bee');            // 3rd Thursday
    assert.equal(on('2026-11-27'), 'bee');            // the day after
    assert.equal(on('2026-11-28'), 'bee');
    assert.equal(on('2026-07-04'), 'bee');
});

test('themes: the switch turns holiday looks off, and a holiday look cannot be saved', () => {
    const h = harness({ day: '2026-11-26' });
    assert.equal(h.T.pick(), 'auto');
    assert.equal(h.T.set('bee'), 'bee');
    assert.equal(h.T.current(), 'bee');
    assert.equal(h.html.dataset.skin, undefined);
    assert.equal(h.T.set('thanksgiving'), null);
    assert.equal(h.T.set('halloween'), null);
    assert.equal(h.T.set('auto'), 'thanksgiving');
    assert.equal(h.html.dataset.skin, 'thanksgiving');
    assert.equal(harness({ day: '2026-07-04', pick: 'thanksgiving' }).T.pick(), 'auto');   // an odd saved value counts as Auto
});

test('themes: Look shows a holiday now without saving it; the next holiday is named', () => {
    const h = harness({ day: '2026-11-28', pick: 'bee' });
    assert.equal(h.T.preview('thanksgiving'), 'thanksgiving');
    assert.equal(h.html.dataset.skin, 'thanksgiving');
    assert.equal(h.T.pick(), 'bee');
    assert.equal(h.data.get('bizzybee_theme'), 'bee');
    assert.equal(h.T.preview('bee'), 'bee');   // only holiday looks can be looked at
    assert.equal(h.T.preview(null), 'bee');
    const next = h.T.nextHoliday();
    assert.equal(next.id, 'halloween');
    assert.equal(next.date.getFullYear(), 2027);
    assert.equal(h.T.holidays().map(x => x.id).join(), 'halloween,thanksgiving');
    assert.equal(h.T.list().map(x => x.id).join(), 'auto,bee');
});

test('themes: the start-up code in boot.js picks the same holiday days', () => {
    const boot = readFileSync(new URL('../src/core/boot.js', import.meta.url), 'utf8');
    assert.match(boot, /d\.getMonth\(\) === 10 && d\.getDay\(\) === 4 && d\.getDate\(\) >= 22 && d\.getDate\(\) <= 28\) \? 'thanksgiving'/);
    assert.match(boot, /d\.getMonth\(\) === 9 && d\.getDate\(\) === 31\) \? 'halloween'/);
});
