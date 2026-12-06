// Dec 5 2026 (Craft): Bee Care is gone; every link goes to Hive Life. Combine sits on a bee in Hive Life.
// The Workaholic trait (id kept) is now Tireless: 25% less fatigue while working.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

const read = p => readFileSync(new URL(p, import.meta.url), 'utf8');

test('Bee Care page is gone and nothing links to it', () => {
    assert.equal(existsSync(new URL('../src/features/bee-care/bee-care.html', import.meta.url)), false);
    for (const f of ['home/home.js', 'home/home.html', 'hive-mind/hive-mind.js', 'combine/combine.html', 'combine/combine.js']) {
        assert.doesNotMatch(read('../src/features/' + f), /bee-care/, f);
    }
});

test('the help links open Hive Life', () => {
    assert.match(read('../src/features/home/home.js'), /hive-mind\.html\?view=life/);
    assert.match(read('../src/features/home/home.html'), /id="home-help" href="\.\.\/hive-mind\/hive-mind\.html\?view=life"/);
    assert.match(read('../src/features/hive-mind/hive-mind.js'), /href="hive-mind\.html\?view=life"/);
    assert.match(read('../src/features/combine/combine.html'), /Back to Hive Life/);
});

test('a bee panel in Hive Life has Combine and what the bee needs', () => {
    const life = read('../src/features/hive-mind/hive-mind-life.js');
    assert.match(life, /combine\/combine\.html\?a=\$\{encodeURIComponent\(bee\.id\)\}/);
    assert.match(life, /Needs: /);
});

test('Tireless: the old Workaholic id tires 25% slower while working', () => {
    const db = read('../src/core/db.js');
    assert.match(db, /'workaholic': \{ label: 'Tireless', text: 'Gets tired 25% slower while working' \}/);
    assert.match(db, /\(L\.birthTrait === 'workaholic' \? 0\.75 : 1\)/);
});
