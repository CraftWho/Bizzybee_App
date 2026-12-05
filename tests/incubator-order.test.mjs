// Dec 4 2026 (Craft): the eggs that can go into the incubator sit right under the machine, before the step stats.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('Eggs waiting comes right after the machine card, before the step stats and the shop', () => {
    const html = readFileSync(new URL('../src/plugins/incubator/incubator.html', import.meta.url), 'utf8');
    const at = s => html.indexOf(s);
    assert.ok(at('ic-machine-card') > -1 && at('id="ic-waiting"') > at('ic-machine-card'));
    assert.ok(at('id="ic-waiting"') < at('id="ic-strip"'));
    assert.ok(at('id="ic-waiting"') < at('id="steps"'));
    assert.ok(at('id="ic-waiting"') < at('id="store"'));
});
