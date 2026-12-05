// Dec 4 2026 (Craft): the phone's update failed on guide.html because Netlify's Pretty URLs rewrote links in pages after the
// build, so the page no longer matched its fingerprint in app-files.json. Processing is off in netlify.toml.
// Also the Netlify sign-in box must open above the top bar.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = p => readFileSync(new URL(p, import.meta.url), 'utf8').replace(/\r\n/g, '\n');

test('netlify.toml switches off Netlify asset processing and Pretty URLs', () => {
    const toml = read('../netlify.toml');
    assert.match(toml, /\[build\.processing\]\s*\n\s*skip_processing = true/);
    assert.match(toml, /\[build\.processing\.html\]\s*\n\s*pretty_urls = false/);
});

test('the sign-in box opens above the app top bar', () => {
    const css = read('../src/core/global.css');
    const z = Number((css.match(/#netlify-identity-widget \{ z-index: (\d+) !important/) || [])[1]);
    const head = Number((css.match(/\.app-head \{[^}]*?z-index: (\d+)/) || [])[1]);
    assert.ok(z > head && head >= 900);
});
