// Dec 3 2026 (Craft): new people tapped their invite and saw a plain sign-in form with no password. The Identity widget
// took the token first. recovery-redirect.js runs before the widget and now holds invite / confirm tokens for login.js.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const read = p => readFileSync(new URL(p, import.meta.url), 'utf8');

function run(hash) {
    const calls = { replaced: null, state: null };
    const window = {};
    const location = { hash, pathname: '/', search: '', replace: u => { calls.replaced = u; } };
    const history = { replaceState: (_a, _b, url) => { calls.state = url; } };
    vm.runInContext(read('../src/core/login/recovery-redirect.js'), vm.createContext({ window, location, history, URLSearchParams, encodeURIComponent }));
    return { window, calls };
}

test('an invite token is held in memory and taken out of the address bar', () => {
    const { window, calls } = run('#invite_token=abc123');
    assert.deepEqual({ ...window.BB_AUTH_TOKEN }, { type: 'invite', token: 'abc123' });
    assert.equal(calls.state, '/');
    assert.equal(calls.replaced, null);
});

test('an email-confirm token is held the same way', () => {
    const { window, calls } = run('#confirmation_token=xyz');
    assert.deepEqual({ ...window.BB_AUTH_TOKEN }, { type: 'confirm', token: 'xyz' });
    assert.equal(calls.state, '/');
});

test('a reset-password link still goes to the reset page, and a plain visit changes nothing', () => {
    const r = run('#recovery_token=rec1');
    assert.match(r.calls.replaced, /reset-password\.html#recovery_token=rec1$/);
    assert.equal(r.window.BB_AUTH_TOKEN, undefined);
    const plain = run('');
    assert.equal(plain.window.BB_AUTH_TOKEN, undefined);
    assert.equal(plain.calls.state, null);
});

test('login.js reads the held token, and recovery-redirect.js loads before the Identity widget', () => {
    assert.match(read('../src/core/login/login.js'), /window\.BB_AUTH_TOKEN/);
    const html = read('../index.html');
    assert.ok(html.indexOf('recovery-redirect.js') > -1 && html.indexOf('recovery-redirect.js') < html.indexOf('netlify-identity-widget.js'));
});

test('onboarding: plain buttons get a gold fill so their dark text can be read', () => {
    const css = read('../src/features/onboarding/onboarding.css');
    assert.match(css, /html \.btn\.btn:not\(\.ghost\)\s*\{[^}]*--fill:/);
    assert.match(css, /\.btn\s*\{[^}]*color:#1a1205/);   // the dark text this fill is for
});
