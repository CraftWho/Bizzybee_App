// WorkerCard (Nov 1 2026, Craft; from 1.0.7, approved demo). One small
// rectangle for a bee at work: face, name, rarity, job, power, and five labeled
// stat bars (health, stamina, fatigue, fullness, happiness). The scores live in db.js (beeJobScore, combPower)
// so auto-manage uses the same numbers.
//   WorkerCard.html(bee, { job, effect, action, label, leader, note, extra, actClass })
//   WorkerCard.state(bee) -> 'faint' | 'sick' | 'ready' | 'rest' | 'hungry' | 'worn' | 'work' | 'idle'
//   WorkerCard.bestJob(bee, jobs) -> { j, s } or null
// Nov 17 2026 (Craft; approved demo): the card's color says how the bee is doing.
const WorkerCard = (() => {
    const esc = (t) => String(t == null ? '' : t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const score = (bee, job) => beeJobScore(bee, job);
    function bestJob(bee, jobs) {
        const ok = jobs.filter(j => BEE_CLASSES[j] && !!BEE_CLASSES[j].maleOnly === (bee.sex === 'm'));
        return ok.map(j => ({ j, s: score(bee, j) })).sort((a, b) => b.s - a.s)[0] || null;
    }
    function state(bee) {
        const L = bee.life || {};
        if (L.faintedAt) return 'faint';
        if (L.nursery || L.sickUntil || (typeof RESCUE_BELOW !== 'undefined' && L.health < RESCUE_BELOW)) return 'sick';
        if (typeof Vault !== 'undefined' && Vault.beeIsReady && Vault.beeIsReady(bee)) return 'ready';
        if (L.recuperate || (L.stamina != null && L.stamina < 10)) return 'rest';
        if (typeof CAFE !== 'undefined' && L.fullness < CAFE.below) return 'hungry';
        if (L.fatigue >= 80 || L.stamina < 30) return 'worn';
        return bee.class ? 'work' : 'idle';
    }
    function html(bee, { job = bee.class, effect = '', action = '', label = '', leader = false, note = '', extra = '', actClass = '' } = {}) {
        const info = job && BEE_CLASSES[job];
        const f = typeof beeFeeling === 'function' ? beeFeeling(bee) : { face: '🙂' };
        const L = bee.life || {};
        const st = state(bee);
        // Nov 30 2026 (Craft; approved demo): every stat has its own bar, name and number. Every bar starts
        // full at 100 and goes down, so a short bar always means "needs care". Fatigue counts up in the
        // save, so it is shown as 100 minus fatigue. Under 40 turns red.
        const stat = (icon, name, v, c) => { const n = Math.max(0, Math.min(100, Math.round(v ?? 0))); return `<span class="wk-stat${n < 40 ? ' low' : ''}"><span aria-hidden="true">${icon}</span><span>${name}</span><i style="--v:${n}%;--c:${c}"></i><b>${n}</b></span>`; };
        return `<div class="wk-card r-${esc(bee.rarity)} st-${st}" data-bee="${esc(bee.id)}">
            <button type="button" class="wk-face" data-card="${esc(bee.id)}" aria-label="Open ${esc(bee.name)}">${f.face}</button>
            <div class="wk-mid"><b>${esc(bee.name)}${bee.sex === 'm' ? ' ♂' : ''}</b>
                <small><span class="wk-r">${esc(bee.rarity)}</span>${info ? ` · ${info.icon} ${esc(info.label)}` : ''}${bee.talent && bee.talent === job ? ' ⭐' : ''}${info ? ` · power ${score(bee, job)}` : ''}${leader ? ' · <span class="wk-lead">🎖 Leader</span>' : ''}</small>
                <span class="wk-stats">${stat('❤️', 'Health', L.health, '#5fd38a')}${stat('⚡', 'Stamina', L.stamina, '#5aa9ff')}${stat('🥱', 'Fatigue', 100 - (L.fatigue || 0), '#ff8a3d')}${stat('🍯', 'Fullness', L.fullness, '#ffcc00')}${stat('😊', 'Happiness', L.happiness, '#e58fff')}</span>
                ${note || (st !== 'work' && st !== 'idle') ? `<small class="wk-why">${note || esc(f.why || '')}</small>` : ''}
                ${effect ? `<small class="wk-eff">${effect}</small>` : ''}</div>
            ${extra}${action ? `<button type="button" class="wk-act${actClass ? ' ' + actClass : ''}" data-wk="${esc(action)}" data-job="${esc(job || '')}" data-bee="${esc(bee.id)}">${esc(label)}</button>` : ''}
        </div>`;
    }
    return { score, bestJob, html, state };
})();
