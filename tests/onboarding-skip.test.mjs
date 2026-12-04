// Dec 4 2026 (Craft): new people did not like the waits in the egg story. Skip buttons on the gift note,
// the 3:00 stretch timer and the sealed-cell wait, and a "Touch and hold the egg" label.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = p => readFileSync(new URL(p, import.meta.url), 'utf8');
const js = read('../src/features/onboarding/onboarding.js');
const html = read('../src/features/onboarding/onboarding.html');

test('the gift note has a Skip button that leaves for the egg', () => {
    assert.match(html, /id="giftSkip"/);
    assert.match(js, /\$\('giftSkip'\)\.onclick[^\n]*leave\(true\)/);
    assert.match(js, /if \(leaving\) return;\s*\n\s*clearTimeout\(timer\)/);   // a skipped note never moves on again
});

test('the stretch timer and the sealed-cell wait each have a Skip button', () => {
    assert.match(js, /data-a="stretchSkip"/);
    assert.match(js, /a === 'stretchSkip'\) \{ T\.stretchEnd = Date\.now\(\)/);
    assert.match(js, /data-a="pupaSkip"/);
    assert.match(js, /a === 'pupaSkip'\) \{ F\.pupaEnd = Date\.now\(\); save\(\)/);
});

test('the egg says "Touch and hold the egg" until it bonds', () => {
    assert.match(html, /id="eggHint"[^>]*>Touch and hold the egg</);
    assert.match(js, /\$\('eggHint'\)\.hidden = true/);
});
