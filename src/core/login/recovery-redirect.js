(() => {
    const params = new URLSearchParams(location.hash.slice(1));
    const token = params.get('recovery_token');
    if (token) {
        // Remove the token before the Identity widget can see or consume it.
        history.replaceState(null, '', location.pathname + location.search);
        location.replace('./src/core/login/reset-password.html#recovery_token=' + encodeURIComponent(token));
        return;
    }
    // Dec 3 2026 (Craft): invite and email-confirm links had the same problem. This file runs before the
    // Identity widget, which was taking the token first, so the "Pick a password" screen never opened and new
    // people saw a plain sign-in form. Hold the token in memory only (never saved) for login.js to read.
    const invite = params.get('invite_token');
    const confirm = params.get('confirmation_token');
    if (invite || confirm) {
        window.BB_AUTH_TOKEN = invite ? { type: 'invite', token: invite } : { type: 'confirm', token: confirm };
        history.replaceState(null, '', location.pathname + location.search);
    }
})();
