// Themes page (Oct 28 2026). The rules live in core/ui/themes/themes.js.
// Nov 28 2026 (Craft): the page says what the look is (BizzyBee Black: black, gold and red), has ONE
// switch for the holiday looks, lists each holiday with its day, and lets you look at one now.
const esc = (t) => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const swatch = (t) => `<span class="th-pv" style="background:linear-gradient(135deg,${t.bg[0]},${t.bg[1]})">${t.colors.map(c => `<i style="background:${c}"></i>`).join('')}</span>`;
const dayText = (d) => d.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
function renderThemes() {
    const on = Themes.pick() === 'auto', now = Themes.current(), look = Themes.previewing();
    const base = Themes.list().find(t => t.id === 'bee');
    const next = Themes.nextHoliday();
    const hol = Themes.holidays();
    const nowT = hol.find(h => h.id === now);
    document.getElementById('th-grid').innerHTML = `
        <div class="th-card th-base" aria-current="true">${swatch(base)}
            <span><b>${base.icon} ${esc(base.label)}</b><span class="th-on on">\u2713 YOUR LOOK</span><small>${esc(base.note)}. The BizzyBee look, all year.</small></span></div>
        <div class="th-card th-switch"><span><b>\u2728 Holiday looks</b><small>${on ? 'On. The app changes by itself on each holiday, then goes back.' : 'Off. The app stays BizzyBee Black every day.'}</small>
            <small class="th-now">Today: ${nowT ? `${nowT.icon} ${esc(nowT.label)}${look ? ' (just looking)' : ''}` : `${base.icon} ${esc(base.label)}`}${next && on && !look ? ` \u00b7 Next: ${next.icon} ${esc(next.label)}, ${next.today ? 'today' : esc(dayText(next.date))}` : ''}</small></span>
            <button type="button" class="th-toggle" role="switch" aria-checked="${on}" aria-label="Holiday looks" data-holiday="${on ? 'off' : 'on'}"><i></i></button></div>
        ${hol.map(h => `<div class="th-card th-hol">${swatch(h)}
            <span><b>${h.icon} ${esc(h.label)}</b><small>${esc(h.note)}. ${esc(h.when)}.</small></span>
            <button type="button" class="bb-btn" data-look="${look === h.id ? '' : esc(h.id)}">${look === h.id ? 'Stop' : 'Look'}</button></div>`).join('')}`;
}
document.addEventListener('DOMContentLoaded', async () => {
    await Vault.init();
    if (typeof Waggle !== 'undefined' && typeof baseWaggleActions === 'function') Waggle.setActions(baseWaggleActions());
    renderThemes();
    document.getElementById('th-grid').addEventListener('click', (e) => {
        const sw = e.target.closest('[data-holiday]');
        if (sw) {
            Themes.set(sw.dataset.holiday === 'on' ? 'auto' : 'bee');
            renderThemes();
            if (typeof Toast !== 'undefined') Toast.show(sw.dataset.holiday === 'on' ? '\u2728 Holiday looks are on.' : '\ud83d\udc1d Holiday looks are off.', 'positive');
            return;
        }
        const lk = e.target.closest('[data-look]');
        if (lk) { Themes.preview(lk.dataset.look || null); renderThemes(); }
    });
    window.addEventListener('theme-changed', renderThemes);
});
