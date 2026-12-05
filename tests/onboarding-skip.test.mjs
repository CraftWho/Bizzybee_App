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

// Dec 4 2026 (Craft): "Been here before?" skips the whole egg story; Save and Delete can sit at the bottom.
test('Been here before: asks name and male/female, adds no starter habits, closes the gift note', () => {
    assert.match(html, /id="beenHere"/);
    assert.match(js, /\$\('beenHere'\)\.onclick = beenHere/);
    assert.match(js, /Please type your name\./);
    assert.match(js, /Please pick male or female\./);
    assert.match(js, /S\.finish\(bhRoyal, bee, \{ starters: false \}\)/);
    assert.match(js, /if \(giftLeave\) giftLeave\(true\)/);
    assert.match(read('../src/core/db.js'), /completeOnboarding\(\{ royal, name, starters = true \}/);
});

test('Save and Delete at the bottom: a setting, applied before paint, with a bottom bar in the form CSS', () => {
    assert.match(read('../src/core/app.js'), /data-formbtn="\$\{h\}"/);
    assert.match(read('../src/core/boot.js'), /bizzybee_formbtn[\s\S]*dataset\.formbtn = 'bottom'/);
    const css = read('../src/core/ui/task-form/task-form.css');
    assert.match(css, /html\[data-formbtn="bottom"\][^{]*\.hf-act\s*\{[^}]*position: fixed/);
    assert.match(css, /data-formbtn="bottom"\]\[data-hand="right"\]/);   // Save follows the thumb
});

// Dec 5 2026 (Craft): with the right hand on, <html data-hand="right"> matched closest('[data-hand]') for every click in the
// Look & feel card, so the Save and Delete setting (and the presets, fonts and colors) could not be changed.
test('Look & feel card: hand and form-button clicks only match buttons, never the <html> attributes', () => {
    const app = read('../src/core/app.js');
    assert.match(app, /e\.target\.closest\('button\[data-hand\]'\)/);
    assert.match(app, /e\.target\.closest\('button\[data-formbtn\]'\)/);
    assert.doesNotMatch(app, /e\.target\.closest\('\[data-hand\]'\)/);
    assert.doesNotMatch(app, /e\.target\.closest\('\[data-formbtn\]'\)/);
});
