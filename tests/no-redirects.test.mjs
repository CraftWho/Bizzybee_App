// Nov 27 2026 (Craft): no page redirects. The 9 old-address redirects were removed; every link in the app uses
// the real address of a page. The only redirects left hide folders that are not part of the site (404).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join, dirname, posix } from 'node:path';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const toml = readFileSync(join(ROOT, 'netlify.toml'), 'utf8').replace(/\r\n/g, '\n');
const reds = [...toml.matchAll(/\[\[redirects\]\]\s*\n\s*from = "([^"]+)"\s*\n\s*to = "([^"]+)"\s*\n\s*status = (\d+)/g)].map(m => ({ from: m[1], to: m[2], status: m[3] }));
function walk(dir, out = []) {
    for (const n of readdirSync(join(ROOT, dir))) {
        const p = posix.join(dir, n);
        if (statSync(join(ROOT, p)).isDirectory()) walk(p, out); else out.push(p);
    }
    return out;
}

test('redirects: none send one page address to another', () => {
    assert.ok(reds.length > 0, 'the redirect list was read');
    for (const r of reds) {
        assert.equal(r.status, '404', `${r.from} is a page redirect`);
        assert.equal(r.to, '/404.html');
    }
});
test('links: no page in the app points at a removed old address', () => {
    const OLD = [/src\/plugins\/habits\//, /src\/plugins\/todos\//, /src\/features\/dictionary\//, /features\/colony\//, /colony-bees\.html/,
        /["'(]\/?reset-password\.html/, /["'(]\/?request-access\.html/, /["'(]\/?suggestions\.html/];
    const files = ['index.html', 'sw.js', 'manifest.json', ...walk('src'), ...walk('get')].filter(f => /\.(html|js|json|css)$/.test(f));
    for (const f of files) {
        const t = readFileSync(join(ROOT, f), 'utf8');
        for (const re of OLD) assert.doesNotMatch(t.replace(/\/\/.*$|\/\*[\s\S]*?\*\/|<!--[\s\S]*?-->/gm, ''), re, `${f} still uses an old address`);
    }
});
test('links: the pages those old addresses stood for still exist at their real address', () => {
    for (const p of ['src/features/habits/habits.html', 'src/features/todos/todos.html', 'src/plugins/dictionary/dictionary.html', 'src/features/hive-mind/hive-mind.html',
        'src/features/hive-mind/hive-visit.html', 'src/features/hive-bees/hive-bees.html', 'src/core/login/reset-password.html',
        'src/features/request-access/request-access.html', 'src/features/suggestions/suggestions.html']) assert.ok(existsSync(join(ROOT, p)), p);
});
