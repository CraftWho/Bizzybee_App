// Guide (Oct 28 2026). Eve explains every feature. The list lives in
// core/ui/hints/hints.js (Hints.GUIDE); add an entry there for each new feature.
const esc = (t) => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// Oct 31 2026 (Craft): the Guide covers every feature and mechanic, so it
// is grouped by topic (each entry's `cat`). Search still looks at everything.
const CATS = ['Getting started', 'Tasks', 'XP & levels', 'Skills', 'Bees & eggs', 'Hive Mind', 'Store & items', 'Social', 'Plugins', 'App & settings', 'Account & saves'];
const item = (g, seen) => `<div class="gd-item" data-g="${esc(g.id)}"><span class="gd-ic" aria-hidden="true">${g.icon}</span>
        <span class="gd-mid"><b>${esc(g.title)}${g.intro && !seen.includes(g.id) ? '<span class="gd-new">NEW</span>' : read(g) ? '<span class="gd-read" title="You\'ve seen this">✓</span>' : ''}</b><small>${esc(g.text)} · v${esc(g.v)}</small></span>
        ${g.page ? `<a class="btn" href="${location.origin}${g.page}?guide=${encodeURIComponent(g.id)}">Show me</a>` : ''}</div>`;
// Nov 1 2026 (Craft): ✓ on features you've already been shown (Eve's intro,
// or that page's tips marked "Don't show again").
// Nov 28 2026 (Craft): an entry is also read once it has been on screen here (see watchRead).
const wasShown = (g) => Hints.seenGuide().includes(g.id) && (g.intro || (!!g.page && Vault.hintSeen(g.page.split('/').pop().replace('.html', ''))));
let readSet = new Set();
const read = (g) => readSet.has(g.id);
function render() {
    const q = (document.getElementById('gd-q').value || '').toLowerCase();
    const seen = Hints.seenGuide();
    const list = Hints.GUIDE.filter(g => (g.title + ' ' + g.text + ' ' + (g.cat || '')).toLowerCase().includes(q));
    const groups = [...CATS, ...new Set(list.map(g => g.cat || 'More').filter(c => !CATS.includes(c)))]
        .map(c => [c, list.filter(g => (g.cat || 'More') === c)]).filter(([, l]) => l.length);
    document.getElementById('gd-list').innerHTML = groups.length
        ? groups.map(([c, l]) => `<h2 class="gd-cat">${esc(c)} <small>${l.length}</small></h2>${l.map(g => item(g, seen)).join('')}`).join('')
        : '<p class="gd-empty">Nothing matches. Try another word.</p>';
    watchRead();
}

// ---- Achievements (Nov 28 2026, Craft) ----------------------------------------------------
// Reading: an entry that stays on screen for a moment counts as read. No tapping needed.
const READ_MS = 1200;
let readObs = null, readQueue = new Set(), readFlush = null;
function watchRead() {
    if (typeof IntersectionObserver === 'undefined') return;
    if (readObs) readObs.disconnect();
    const timers = new Map();
    readObs = new IntersectionObserver((entries) => entries.forEach(e => {
        const id = e.target.dataset.g;
        if (!e.isIntersecting) { clearTimeout(timers.get(id)); timers.delete(id); return; }
        if (readSet.has(id) || timers.has(id)) return;
        timers.set(id, setTimeout(() => {
            timers.delete(id); readSet.add(id); readQueue.add(id);
            const b = e.target.querySelector('.gd-mid b');
            if (b && !b.querySelector('.gd-read, .gd-new')) b.insertAdjacentHTML('beforeend', '<span class="gd-read" title="Read">✓</span>');
            clearTimeout(readFlush);
            readFlush = setTimeout(() => { Vault.markGuideRead([...readQueue]); readQueue.clear(); renderAch(); }, 600);
        }, READ_MS));
    }), { threshold: 0.6 });
    document.querySelectorAll('#gd-list .gd-item[data-g]').forEach(el => { if (!readSet.has(el.dataset.g)) readObs.observe(el); });
}
const tutCount = () => { const l = typeof ItemIntro !== 'undefined' ? ItemIntro.list() : []; return { done: l.filter(t => t.done).length, total: l.length }; };
const achPrize = (r) => [r.coins ? `🪙 ${r.coins}` : '', r.pollen ? `🌼 ${r.pollen}` : '', r.tickets ? `🎟️ ${r.tickets} ticket${r.tickets === 1 ? '' : 's'}` : '', r.title ? `🏅 Title: ${esc(r.title)}` : ''].filter(Boolean).join(' · ');
function renderAch() {
    const host = document.getElementById('gd-ach');
    const all = Vault.guideAchievementList(Hints.GUIDE, tutCount());
    document.getElementById('gd-ach-n').textContent = `${all.filter(a => a.claimed).length} of ${all.length} claimed`;
    host.innerHTML = all.map(a => a.secret
        ? '<div class="gd-item gd-ach secret"><span class="gd-ic" aria-hidden="true"></span><span class="gd-mid"><b>???</b><small>???</small></span></div>'
        : `<div class="gd-item gd-ach${a.done ? ' done' : ''}"><span class="gd-ic" aria-hidden="true">${a.icon}</span>
        <span class="gd-mid"><b>${esc(a.name)}${a.claimed ? ' <span class="gd-read" title="Claimed">✓</span>' : ''}</b><small>${esc(a.how)}</small>
            <span class="gd-bar" role="progressbar" aria-valuemin="0" aria-valuemax="${a.need}" aria-valuenow="${a.have}"><i style="width:${a.need ? Math.round(a.have / a.need * 100) : 0}%"></i></span>
            <small class="gd-prize">${a.have} / ${a.need} · ${a.claimed ? 'Reward collected' : achPrize(a.reward)}</small></span>
        ${a.done && !a.claimed ? `<button type="button" class="btn gd-go" data-ach="${esc(a.id)}">Claim</button>` : ''}</div>`).join('');
    host.onclick = (e) => {
        const b = e.target.closest('[data-ach]'); if (!b) return;
        const r = Vault.claimGuideAchievement(b.dataset.ach, Hints.GUIDE, tutCount());
        if (!r.ok) { if (typeof Toast !== 'undefined') Toast.show(r.error || 'Already claimed.', 'negative'); renderAch(); return; }
        if (typeof Toast !== 'undefined') Toast.show(`🏆 ${r.name}: ${achPrize(r.reward).replace(/<[^>]+>/g, '')}${r.reward.title ? '. Wear it in Ranks & Titles.' : ''}`, 'positive');
        renderAch();
    };
}
// Tutorials (Nov 23 2026, Craft): finish a walk-through for a small reward, once.
function renderTuts(tries = 0) {
    const host = document.getElementById('gd-tuts');
    if (typeof ItemIntro === 'undefined') { if (tries < 40) setTimeout(() => renderTuts(tries + 1), 150); else host.closest('main').querySelectorAll('#gd-tuts, .gd-tuts-h').forEach(x => x.remove()); return; }
    const all = ItemIntro.list();
    const done = all.filter(t => t.done).length;
    document.getElementById('gd-tuts-n').textContent = `${done} of ${all.length} done`;
    const prize = (r) => [r.coins ? `${r.coins} coins` : '', r.pollen ? `${r.pollen} Pollen` : ''].filter(Boolean).join(' + ');
    host.innerHTML = all.map(t => `<div class="gd-item gd-tut${t.done ? ' done' : ''}"><span class="gd-ic" aria-hidden="true">${t.icon}</span>
        <span class="gd-mid"><b>${esc(t.title)}${t.done ? ' <span class="gd-read" title="Done">✓</span>' : ''}</b><small>${esc(t.tip || t.what || '')}</small><small class="gd-prize">🎁 ${t.done ? 'Reward collected' : prize(t.reward)}</small></span>
        ${t.done ? `<button type="button" class="btn" data-tut="${esc(t.id)}">Again</button>` : t.ready ? `<button type="button" class="btn gd-go" data-tut="${esc(t.id)}">Start</button>` : '<span class="gd-locked">Not yet</span>'}</div>`).join('');
    host.onclick = (e) => { const b = e.target.closest('[data-tut]'); if (b) ItemIntro.go(b.dataset.tut); };
}
async function start(tries = 0) {
    if (typeof Hints === 'undefined') { if (tries < 60) setTimeout(() => start(tries + 1), 100); return; }
    await Vault.init();
    // Entries you had already been shown before Nov 28 2026 keep their ✓ and count as read.
    Vault.markGuideRead(Hints.GUIDE.filter(wasShown).map(g => g.id));
    readSet = new Set(Vault.guideRead());
    render();
    renderAch();
    renderTuts();
    document.getElementById('gd-q').addEventListener('input', render);
}
document.addEventListener('DOMContentLoaded', () => start());
