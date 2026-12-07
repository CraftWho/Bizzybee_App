// HIVE LIFE view (Oct 2026, approved demos). The hive is six combs (rooms):
// Royal Chamber, Nursery, Honey Factory, Workshop, Cafeteria, Rest Comb, No Job, Fainted and Entrance.
// Each bee sits on its job's comb (BEE_CLASSES zone in db.js); Foragers and
// Scouts fly out from the Entrance to the meadow. Tap a comb to manage it:
// see its bees, change jobs, add resting bees, and pick jobs for eggs that
// haven't hatched yet. Faces pop out of bees: 😊 happy, 😢 lacking food,
// rest or health, 😠 no job for 3+ days (beeFeeling in db.js).
// Up to 3 bees are drawn per comb, then a +N badge. The old inside view
// stays available as "Classic" (hive-mind.js).
const HiveLife = (() => {
    // Nov 10 2026 (Craft): the combs touch like the Skills tree (no gaps). Rows of 3-2-3-1. Each cell is 32% wide,
    // odd rows sit half a cell over, rows step 0.75 of a cell height. T(row) = top in the old scale.
    const YK = 0.853;   // an offset inside a cell, as % of the map height
    const XK = 32 / 31;  // an offset inside a cell, scaled for the wider cell
    const XO = (v) => v * XK;
    const T = (r) => (1 + 19.1 * r) / YK;
    const COMBS = [
        { id: 'royal', icon: '👑', name: 'Royal Chamber', jobs: ['attendant', 'drone'], x: 34, y: T(0), text: 'Your Queen lives here.' },
        { id: 'nursery', icon: '🥚', name: 'Nursery', jobs: ['nurse', 'rescue'], x: 2, y: T(0), text: 'New bees start as eggs here. Nurses speed hatching and healing. The Rescue Team carries hurt and sick bees to a bed.' },
        { id: 'honey', icon: '🍯', name: 'Honey Factory', jobs: ['honeymaker', 'watercarrier', 'fanner'], x: 66, y: T(0), text: 'Honey Makers make Honey Drops and stored honey. Fanners dry nectar faster. Water Carriers keep workers fresh.' },
        { id: 'workshop', icon: '🔨', name: 'Workshop', jobs: ['architect', 'cleaner', 'waxmaker'], x: 50, y: T(1), text: 'Comb Builders add quest loot. Wax Makers raise the loot limit. Cleaners soften lost raids.' },
        { id: 'rest', icon: '💤', name: 'Rest Comb', jobs: [], x: 18, y: T(1), text: 'Resting bees sleep and heal. They do not get hungrier here. At the Return level they go back to their comb as Ready.' },
        { id: 'entrance', icon: '🛡️', name: 'Entrance', jobs: ['guardian', 'barrier', 'collector', 'scout'], x: 66, y: T(2), text: 'Guards and Sealers fight raids. Foragers and Scouts fly out from here.' },
        { id: 'cafeteria', icon: '🍽️', name: 'Cafeteria', jobs: ['receiver'], x: 34, y: T(2), text: 'Hungry bees walk here, eat, and go back to what they were doing. Each meal costs stored honey. Receivers keep it cheap.' },
        { id: 'nojob', icon: '🪀', name: 'Play Yard', jobs: [], x: 2, y: T(2), text: 'Bees with no job play here by day, which keeps them happy. With Auto-manage on, they go to work when a job opens. After 3 days without work they get upset.' },
        { id: 'fainted', icon: '😵', name: 'Fainted', jobs: [], x: 18, y: T(3), text: 'Bees that fainted. They wake by themselves after 2 days, or a Nurse wakes one a day. Tap one to revive it faster.' },
        { id: 'grave', icon: '⚰️', name: 'Grave Comb', jobs: ['undertaker'], x: 50, y: T(3), text: 'Undertakers lay finished To-Dos older than a week to rest in the Archive, up to 5 each a day. Each leaves 1 Pollen.' }
    ];
    // Nov 9 2026 (Craft): the map has 9 combs now, so it is taller. Every y below is
    // written on the old scale and scaled by YK.
    const Y = (v) => v * YK;
    const ZONE_ROOM = { royal: 'royal', brood: 'nursery', honey: 'honey', comb: 'workshop', entrance: 'entrance', outside: 'entrance', cafe: 'cafeteria', grave: 'grave' };
    const CAP = 3;
    const esc = (t) => String(t == null ? '' : t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const rand = (a, b) => a + Math.random() * (b - a);
    const zoneOf = (bee) => {
        if (!bee.life || bee.life.faintedAt || bee.life.hatchOn || bee.life.stamina < 10 || !bee.class) return 'rest';
        const info = BEE_CLASSES[bee.class];
        return info && info.zone ? info.zone : 'rest';
    };
    // Nov 9 2026 (Craft): where a bee is right now. Fainted, in a Nursery bed, at the
    // Cafeteria (a meal in the last CAFE.stayMin minutes), recuperating, no job, or at work.
    const roomOf = (bee) => {
        if (beeIsBrood(bee)) return 'nursery';
        const L = bee.life || {};
        if (L.faintedAt) return 'fainted';
        if (L.nursery) return 'nursery';
        if (Vault.beeIsReady && Vault.beeIsReady(bee)) { const home = COMBS.find(c => c.jobs.includes(L.restFrom)); if (home) return home.id; }   // Nov 17 2026 (Craft): rested, back in its comb
        if (L.recuperate || (L.stamina != null && L.stamina < 10)) return 'rest';   // Nov 17 2026: sleeping beats a meal eaten earlier
        if (L.cafeAt && Date.now() - Date.parse(L.cafeAt) < CAFE.stayMin * 60000) return 'cafeteria';
        if (!bee.class) return 'nojob';
        return ZONE_ROOM[zoneOf(bee)] || 'rest';
    };
    const nurseCount = () => Vault._workers('nurse').length;
    const jobsFor = (bee, list = Object.keys(BEE_CLASSES)) => list.filter(j => !!BEE_CLASSES[j].maleOnly === (bee.sex === 'm'));
    const isOut = (bee) => zoneOf(bee) === 'outside';

    // A face that floats up and fades (inside the hive or over the page).
    function popFace(parent, face, left, top, fixed = false) {
        const p = document.createElement('div');
        p.className = 'hl-face' + (fixed ? ' is-fixed' : '');
        p.textContent = face;
        p.style.left = typeof left === 'number' ? left + (fixed ? 'px' : '%') : left;
        p.style.top = typeof top === 'number' ? top + (fixed ? 'px' : '%') : top;
        parent.appendChild(p);
        setTimeout(() => p.remove(), 2300);
    }
    // Who gets a face this round: every unhappy bee, some happy ones.
    const wantsFace = (f) => f.key === 'sad' || f.key === 'upset' || ((f.key === 'happy' || f.key === 'asleep' || f.key === 'eating') && Math.random() < 0.4) || f.key === 'sleepy' || f.key === 'bored';

    // ---- the comb ----------------------------------------------------------
    function mountComb(host, { bees, onBeeClick, onChange }) {
        host.innerHTML = `<div class="hl-hive" role="group" aria-label="Your hive. Tap a comb to manage it.">
            <div class="hl-meadow" aria-hidden="true"><span>🌼</span><span>🌸</span><span>🌻</span><span>🌷</span><span>🌼</span></div></div>`;
        const hive = host.querySelector('.hl-hive');
        const walkers = [];
        const timers = [];
        const today = todayISO();
        const byRoom = {};
        COMBS.forEach(c => { byRoom[c.id] = []; });
        bees.forEach(b => byRoom[roomOf(b)].push(b));

        const place = (w) => {
            const [x1, y1, x2, y2] = w.box;
            const nx = rand(x1, x2), ny = rand(y1, y2);
            w.el.classList.toggle('flip', nx < w.x);
            w.x = nx; w.y = ny;
            w.el.style.left = nx + '%'; w.el.style.top = ny + '%';
        };
        const addWalker = (bee, box, kind = '') => {
            const el = document.createElement('span');
            el.className = 'hl-bee' + kind + (bee && bee.life && bee.life.faintedAt ? ' is-faint' : '');
            el.setAttribute('aria-hidden', 'true');
            el.innerHTML = kind === ' is-egg' ? `<span class="hl-b hl-egg">${typeof EggDesign !== 'undefined' ? EggDesign.forBee(bee) : '🥚'}</span>` : `<span class="hl-b">🐝</span>${kind === ' is-queen' ? '<span class="hl-tag">👑</span>' : ''}`;
            hive.appendChild(el);
            const w = { el, box, x: (box[0] + box[2]) / 2, y: (box[1] + box[3]) / 2, bee, still: kind === ' is-egg' || !!(bee && bee.life && bee.life.faintedAt) };
            walkers.push(w); place(w);
        };

        const needy = [];
        COMBS.forEach(c => {
            const list = byRoom[c.id];
            const eggs = list.filter(beeIsBrood);
            const shown = list.filter(b => !beeIsBrood(b) && !isOut(b));
            const out = list.filter(isOut).length;
            const unhappy = list.filter(b => { const k = beeFeeling(b, today).key; return k === 'sad' || k === 'upset' || k === 'fainted'; }).length;
            const beds = list.filter(b => b.life && b.life.nursery && !beeIsBrood(b)).length;
            const count = c.id === 'nursery' ? `${shown.length - beds} here · ${eggs.length} egg${eggs.length === 1 ? '' : 's'}${beds ? ` · ${beds} healing` : ''}`
                : c.id === 'entrance' ? `${shown.length} here${out ? ` · ${out} out` : ''}`
                : `${shown.length} bee${shown.length === 1 ? '' : 's'}`;
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'hl-cell' + (unhappy ? ' alert' : '');
            btn.dataset.comb = c.id;   // Nov 1 2026 (Craft): each comb has its own color
            btn.style.left = c.x + '%'; btn.style.top = Y(c.y) + '%';
            btn.setAttribute('aria-label', `${c.name}, ${count}${unhappy ? `, ${unhappy} need${unhappy === 1 ? 's' : ''} help` : ''}. Tap to manage.`);
            // Nov 1 2026 (Craft): a comb opens with your level. Locked: a black
            // outline, nothing else. A red dot = an open job with nobody in it.
            const openIn = c.jobs.filter(j => Vault.hiveOpenJobs().includes(j));
            if (c.jobs.length && !openIn.length) {
                const lock = document.createElement('div');
                lock.className = 'hl-cell is-locked';
                lock.setAttribute('aria-hidden', 'true');
                lock.style.left = c.x + '%'; lock.style.top = Y(c.y) + '%';
                hive.appendChild(lock);
                return;
            }
            const empty = openIn.some(j => !Vault.jobHolder(j));
            if (empty) needy.push(c.name);
            btn.innerHTML = `<span class="hl-in"><span class="hl-ic">${c.icon}</span><span class="hl-nm">${c.name}</span><span class="hl-ct">${count}</span></span>${unhappy ? `<span class="hl-dot">${unhappy}</span>` : ''}${empty ? '<span class="hl-need" title="Needs workers"></span>' : ''}`;
            if (empty) btn.setAttribute('aria-label', btn.getAttribute('aria-label') + ' Needs workers.');
            btn.addEventListener('click', () => openRoom(c.id, { onBeeClick, onChange }));
            hive.appendChild(btn);
            // Bees wander in the lower half of their comb.
            const box = [c.x + XO(8), Y(c.y + 19), c.x + XO(23), Y(c.y + 25)];
            if (c.id === 'royal') addWalker(null, [c.x + XO(13), Y(c.y + 19), c.x + XO(18), Y(c.y + 22)], ' is-queen');
            if (c.id === 'nursery') eggs.slice(0, CAP).forEach((b, i) => addWalker(b, [c.x + XO(7 + i * 6), Y(c.y + 6), c.x + XO(7 + i * 6), Y(c.y + 6)], ' is-egg'));
            shown.slice(0, CAP).forEach(b => addWalker(b, box));
            if (shown.length > CAP) {
                const more = document.createElement('span');
                more.className = 'hl-more'; more.textContent = '+' + (shown.length - CAP);
                more.style.left = (c.x + XO(24)) + '%'; more.style.top = Y(c.y + 17) + '%';
                hive.appendChild(more);
            }
        });

        // Nov 1 2026 (Craft): "The Hive is Buzzing" banner + the auto-manage panel.
        const allAsleep = !!(Vault.hiveAllAsleep && Vault.hiveAllAsleep());   // Nov 17 2026 (Craft): 💤 when every bee sleeps
        if (needy.length || allAsleep) {
            const bz = document.createElement('div');
            bz.className = 'hl-buzz';
            bz.innerHTML = allAsleep ? '💤 <b>The hive is asleep</b>' : '🐝 <b>The Hive is Buzzing!</b>';
            host.prepend(bz);
        }
        host.prepend(autoPanel());
        lastMount = { onBeeClick, onChange };
        timers.push(setInterval(() => { walkers.forEach(w => { if (!w.still && Math.random() < 0.7) place(w); }); }, 1700));

        // Faces pop out of the bees you can see.
        const faces = () => {
            if (document.hidden) return;
            walkers.filter(w => w.bee && !beeIsBrood(w.bee)).forEach((w, i) => {
                const f = beeFeeling(w.bee, todayISO());
                if (!wantsFace(f)) return;
                setTimeout(() => popFace(hive, f.face, w.x, w.y - 4), i * 240);
            });
        };
        timers.push(setTimeout(faces, 600));
        timers.push(setInterval(faces, 6500));

        // Foragers and Scouts: meadow -> Entrance comb -> meadow, with loot.
        const flyers = bees.filter(isOut);
        const door = COMBS.find(c => c.id === 'entrance');
        const trip = () => {
            if (!flyers.length || document.hidden) return;
            const bee = flyers[Math.floor(Math.random() * flyers.length)];
            const f = document.createElement('div');
            f.className = 'hl-flyer';
            f.innerHTML = `<span class="hl-b">🐝</span><span class="hl-name">${esc(bee.name)}</span>`;
            f.style.left = rand(5, 90) + '%'; f.style.top = '96%';
            hive.appendChild(f);
            requestAnimationFrame(() => requestAnimationFrame(() => { f.style.left = (door.x + XO(15)) + '%'; f.style.top = Y(door.y + 26) + '%'; }));
            setTimeout(() => {
                const fe = beeFeeling(bee, todayISO());
                popFace(hive, wantsFace(fe) && fe.key !== 'happy' ? fe.face : (bee.class === 'scout' ? '💃' : '🌼'), door.x + XO(13), Y(door.y + 20));
                f.style.left = rand(5, 90) + '%'; f.style.top = '106%';
                setTimeout(() => f.remove(), 2300);
            }, 2300);
        };
        if (flyers.length) { timers.push(setTimeout(trip, 800)); timers.push(setInterval(trip, 4800)); }
        else if (Vault.hiveOpenJobs().includes('collector')) {   // Nov 1 2026 (Craft): no hint before Foragers open
            const note = document.createElement('span');
            note.className = 'hl-label hl-meadow-note'; note.textContent = 'No Foragers out. Tap the Entrance to give a bee the Forager job.';
            hive.appendChild(note);
        }
        return { destroy() { timers.forEach(t => { clearInterval(t); clearTimeout(t); }); host.innerHTML = ''; } };
    }

    // ---- a comb's pop-up ---------------------------------------------------
    let sheet = null, backTo = null, lastMount = null, sheetRoom = null;
    // Nov 17 2026 (Craft): the hive tends itself (Vault.tendNow). When it moves bees, redraw what you are looking at.
    if (typeof window !== 'undefined') window.addEventListener('hive-tended', () => {
        if (!lastMount) return;
        if (sheet && sheetRoom) openRoom(sheetRoom, lastMount);
        else if (lastMount.onChange) lastMount.onChange();
    });
    // Nov 1 2026 (Craft): after a bee's card closes, reopen the comb it came from.
    function reopenLast() {
        const id = backTo; backTo = null;
        if (id && lastMount) openRoom(id, lastMount);
    }
    // Auto-manage panel (Nov 1 2026, Craft; approved demos). Nothing at all
    // shows until auto-manage or Auto-swap is unlocked: no hints.
    // Nov 21 2026 (Craft: "it should just say change... the button can handle that"):
// a centered pop-up to pick the Manager. Shows each Rare+ bee's mood, stamina and happiness.
function managerPicker(done) {
    const cands = Vault.managerCandidates ? Vault.managerCandidates() : [];
    const cur = (Vault.hiveManager && Vault.hiveManager()) || null;
    const bg = document.createElement('div');
    bg.className = 'hl-pick-scrim';
    const row = (b) => {
        const L = b.life || {}, job = b.class && BEE_CLASSES[b.class] ? BEE_CLASSES[b.class].label : 'No job';
        const face = typeof beeFeeling === 'function' ? beeFeeling(b).face : '🐝';
        return `<button type="button" class="hl-pick-row" data-mgrset="${esc(b.id)}" aria-pressed="${!!(cur && cur.beeId === b.id)}">
            <span class="hl-pick-face" aria-hidden="true">${esc(face)}</span>
            <span class="hl-pick-n"><b>${esc(b.name)}</b><small>${esc(b.rarity)} · ${esc(job)}</small></span>
            <span class="hl-pick-v">⚡${Math.round(L.stamina || 0)} 😊${Math.round(L.happiness || 0)}</span>
            ${cur && cur.beeId === b.id ? '<span class="hl-pick-now">Now</span>' : ''}</button>`;
    };
    bg.innerHTML = `<div class="hl-pick" role="dialog" aria-modal="true" aria-labelledby="hl-pick-t">
        <h3 id="hl-pick-t">👔 Pick your Manager</h3>
        <p>A Rare or better bee. It runs auto on ${Vault.managerFeedPct()}% of the XP you earn, as you earn it. Pick a happy, rested one.</p>
        <div class="hl-pick-list">${cands.map(row).join('') || '<p>No Rare or better bee yet.</p>'}</div>
        <button type="button" class="hl-pick-x" data-close>Close</button></div>`;
    const close = () => { bg.remove(); document.removeEventListener('keydown', esc_); };
    const esc_ = (e) => { if (e.key === 'Escape') close(); };
    bg.addEventListener('click', (e) => {
        if (e.target === bg || e.target.closest('[data-close]')) { close(); return; }
        const ms = e.target.closest('[data-mgrset]');
        if (!ms) return;
        const r = Vault.setManager(ms.dataset.mgrset);
        if (typeof Toast !== 'undefined') Toast.show(r.ok ? `👔 ${r.bee.name} is your Manager now.` : r.error, r.ok ? 'positive' : 'negative');
        close(); if (r.ok && done) done();
    });
    document.addEventListener('keydown', esc_);
    document.body.appendChild(bg);
    const first = bg.querySelector('[aria-pressed="true"]') || bg.querySelector('.hl-pick-row'); if (first) first.focus();
}

function autoPanel() {
        const el = document.createElement('div');
        const st = Vault.hiveAutoStatus && Vault.hiveAutoStatus();
        const swap = Vault.autoSwapUnlocked && Vault.autoSwapUnlocked();
        if (!st || (!st.on && !swap)) return el;
        const L = st.leader;
        el.className = 'hl-auto' + (st.running || swap ? ' on' : '');
        let html = !st.on ? '' : st.running ? `<b>🤖 Auto-manage</b> · 👔 ${esc(L.name)}`
            : `<b>⏸ Auto-manage</b> · ${st.level === 'off' ? 'your Manager is resting' : st.stuck ? `${esc(st.stuck.name)} is tired` : 'no Manager'}`;
        // Nov 21 2026 (Craft; approved): the Manager bee card. Runs on a share of the XP you earn, as you earn it; burns 10 energy a day.
        if (st.on) {
            const m = st.manager, e = m ? Math.round(Vault.managerEnergy()) : 0;
            const STEP = { full: ['Full speed', '#4cd27a'], slow: ['Tired: auto checks every 3 hours', '#ffcc00'], swap: ['Worn out: only swaps tired bees', '#ff8a3d'], off: ['Exhausted and resting: auto is off', '#ff5a5a'], none: ['No Manager', '#a8996f'] };
            const [said, col] = STEP[st.level] || STEP.none;
            const today = Vault.managerFeedToday ? Vault.managerFeedToday() : { xp: 0, feed: 0 };
            const cands = Vault.managerCandidates ? Vault.managerCandidates() : [];
            html += m && m.bee ? `<div class="hl-mgr">
                <div class="hl-mgr-top"><span class="hl-mgr-face">${esc(typeof beeFeeling === 'function' ? beeFeeling(m.bee).face : '🐝')}</span><span class="hl-mgr-n"><b>👔 ${esc(m.bee.name)}</b><small style="color:${col}">${said}</small></span><button type="button" class="hl-mgr-ch" data-mgr="pick">Change</button></div>
                <div class="hl-mgr-bar" role="meter" aria-label="Manager energy" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${e}"><i style="width:${e}%;background:${col}"></i></div>
                <small>⚡ ${e}/100 · eats ${Vault.managerFeedPct()}% of the XP you earn, as you earn it (today: +${today.feed} from ${today.xp} XP) · −10 a day${m.lastFeed ? ` · yesterday +${m.lastFeed.feed}` : ''}</small>
              </div>` : `<div class="hl-mgr"><small>👔 Pick a Rare or better bee to be your Manager. It runs auto on a share of the XP you earn.</small><button type="button" class="hl-mgr-ch" data-mgr="pick">Pick a Manager</button></div>`;
            // Nov 21 2026 (Craft): only the Manager shows here; "Change" opens a picker (no list of every bee).
        }
        if (swap) {
            const P = Vault.autoSwapPrefs();
            const bees = Vault.getHiveBees().filter(b => b.rarity !== 'Royal' && !beeIsBrood(b) && !(b.life && b.life.faintedAt));
            const last = Vault.state.hive.lastSwap;
            const byId = (id) => Vault.getHiveBees().find(b => b.id === id);
            const lastLine = last && Date.now() - Date.parse(last.at) < 6 * 3600000 && byId(last.in) && byId(last.out)
                ? `<small>🔄 ${esc(byId(last.in).name)} took over the ${esc(BEE_CLASSES[last.job].label)} job. ${esc(byId(last.out).name)} is resting.</small>` : '';
            html += `<div class="hl-swap">
                <div class="hl-swap-row"><b class="hl-swap-t">🔄 Auto-swap</b><button type="button" class="hl-sw" data-swap="toggle" role="switch" aria-checked="${P.on}" aria-label="Auto-swap"><i></i></button></div>
                ${P.on ? `<div class="hl-swap-row"><span class="hl-swap-l">Swap below</span><input type="range" min="10" max="60" step="5" value="${P.pct}" data-swap="pct" aria-label="Swap a bee out when its stamina or happiness drops below this"><span class="hl-swap-p">${P.pct}%</span></div>
                <small class="hl-swap-note">⚡ Tired bees go rest. 😊 Unhappy bees go play until they cheer up.</small>
                <div class="hl-swap-row"><span class="hl-swap-l">Return at</span><input type="range" min="50" max="100" step="5" value="${P.returnPct}" data-swap="ret" aria-label="A resting bee goes back to work at this stamina"><span class="hl-swap-p">${P.returnPct}%</span></div>
                <div class="hl-seg"><button type="button" data-swap="auto" aria-pressed="${P.mode === 'auto'}">Automatic</button><button type="button" data-swap="pick" aria-pressed="${P.mode === 'pick'}">I choose</button></div>
                ${P.mode === 'pick' ? `<div class="hl-pool">${bees.map(b => `<button type="button" class="hl-chip" data-pool="${esc(b.id)}" aria-pressed="${P.pool.includes(b.id)}">${esc(b.name)}</button>`).join('')}</div>` : ''}
                ${lastLine}` : ''}</div>`;
        }
        el.innerHTML = html;
        el.addEventListener('click', (e) => {
            const mp = e.target.closest('[data-mgr]');
            if (mp) { managerPicker(() => el.replaceWith(autoPanel())); return; }
            const b = e.target.closest('[data-swap], [data-pool]');
            if (!b) return;
            const P = Vault.autoSwapPrefs();
            if (b.dataset.swap === 'toggle') Vault.setAutoSwap({ on: !P.on });
            else if (b.dataset.swap === 'auto' || b.dataset.swap === 'pick') Vault.setAutoSwap({ mode: b.dataset.swap });
            else if (b.dataset.pool) Vault.setAutoSwap({ pool: P.pool.includes(b.dataset.pool) ? P.pool.filter(x => x !== b.dataset.pool) : [...P.pool, b.dataset.pool] });
            el.replaceWith(autoPanel());
        });
        el.addEventListener('input', (e) => {
            if (e.target.dataset.swap !== 'pct' && e.target.dataset.swap !== 'ret') return;
            const v = Number(e.target.value);
            e.target.nextElementSibling.textContent = v + '%';
            Vault.setAutoSwap(e.target.dataset.swap === 'ret' ? { returnPct: v } : { pct: v });   // Nov 16 2026 (Craft): Return at
        });
        return el;
    }
    function closeRoom() {
        if (!sheet) return;
        sheet.remove(); sheet = null; sheetRoom = null;
        document.removeEventListener('keydown', onKey);
    }
    function onKey(e) { if (e.key === 'Escape') closeRoom(); }

    function roomStats(c, list) {
        const mats = (Vault.state.inventory && Vault.state.inventory.materials) || {};
        const live = Vault._lifeBees().filter(b => !beeIsBrood(b));
        // Nov 9 2026 (Craft): the bar here is STORED HONEY (what the Cafeteria spends). Hunger moved to the Cafeteria.
        const stock = Math.round((Vault.state.hive && typeof Vault.state.hive.honey === 'number') ? Vault.state.hive.honey : HONEY_START);
        if (c.id === 'honey') {
            const pct = Math.round(stock / HONEY_CAP * 100);
            const makers = Vault._workers('honeymaker').length, fans = Vault._workers('fanner').length;
            return `<div class="hl-meter"><span>Stored honey</span><span>${stock}/${HONEY_CAP}</span></div><span class="hl-bar"><i style="width:${pct}%;background:#ffcc00"></i></span>
                <p class="hl-note">🍯 ${mats['honey-drop'] || 0} Honey Drops · 🌼 ${mats.pollen || 0} Pollen. Honey Makers add 1.5 an hour${makers ? ` (${makers} working)` : ''}, Fanners add 0.75${fans ? ` (${fans} working)` : ''}. Each finished task adds 1 and each day adds ${HONEY_PER_DAY}.</p>`;
        }
        if (c.id === 'cafeteria') {
            const full = live.length ? Math.round(live.reduce((n, b) => n + b.life.fullness, 0) / live.length) : 0;
            const recv = Vault._workers('receiver').length;
            const diners = list.filter(b => b.life && b.life.cafeAt && roomOf(b) === 'cafeteria').length;
            return `<div class="hl-meter"><span>Hive fullness</span><span>${full}%</span></div><span class="hl-bar"><i style="width:${full}%;background:#ffcc00"></i></span>
                <p class="hl-note">🍽️ A bee under ${CAFE.below} fullness eats here: +${CAFE.meal} fullness for ${CAFE.cost} stored honey (${stock} left). ${recv ? `${recv} Receiver${recv === 1 ? '' : 's'} working: some meals are free.` : 'A working Receiver makes some meals free.'} ${diners ? `${diners} eating now.` : ''}${stock < 1 ? ' <b>Out of honey!</b> Bees go hungry until the stock fills.' : ''}</p>`;
        }
        if (c.id === 'nursery') {
            const n = nurseCount();
            const bd = Vault.nurseryBeds();
            return `<p class="hl-note">Eggs take ${LIFE.broodDays} days to hatch${n ? `. A Nurse is working, so it's ${LIFE.broodDays - 1} day` : '. A working Nurse Bee makes it 1 day faster'}. 🛏️ Beds ${bd.used}/${bd.total}. ${Vault._workers('rescue').length ? 'The Rescue Team is on watch.' : 'A Rescue Team bee would carry hurt bees here by itself.'}</p>`;
        }
        if (c.id === 'royal') {
            const drone = !!(Vault.state.hive && Vault.state.hive.droneBoost);
            // Nov 1 2026 (Craft): say nothing about Drones until that job opens.
            return Vault.hiveOpenJobs().includes('drone') ? `<p class="hl-note">♂️ Drone boost: ${drone ? '<b>ready</b> for your next pull' : 'not yet'}.</p>` : '';
        }
        if (c.id === 'workshop') {
            const cap = 3 + Math.min(2, Vault._workers('waxmaker').length);
            const rolls = Math.min(cap, Vault._workers('architect').length);
            return `<p class="hl-note">🔨 Quest loot: +${rolls} roll${rolls === 1 ? '' : 's'} (max ${cap}). ${Vault._workers('cleaner').length ? 'Cleaners are keeping the hive tidy.' : 'No Cleaner yet.'}</p>`;
        }
        if (c.id === 'entrance') {
            const def = 15 + Vault._workers('guardian').reduce((n, b) => n + (b.stats.defense || 0) + (b.life.birthTrait === 'iron-shell' ? 10 : 0), 0)
                + Vault._workers('barrier').reduce((n, b) => n + Math.round((b.stats.hp || 0) * 0.4), 0);
            return `<p class="hl-note">🛡️ Raid defense ${def} · ${Math.round(raidChance(Vault.getHiveStreak()) * 100)}% raid risk a day. ${list.filter(isOut).length} out foraging.</p>`;
        }
        if (c.id === 'nojob') return `<p class="hl-note">Bees here play by day, which keeps them happy. Tap Assign to give one a job, or turn on Auto-manage. Upset after 3 days without work.</p>`;
        if (c.id === 'grave') return `<p class="hl-note">⚰️ ${Vault._workers('undertaker').length ? 'Undertakers at work: up to 5 To-Dos each, once a day after 9 AM.' : 'No Undertaker yet. Give a bee with the Undertaker talent this job.'}</p>`;
        if (c.id === 'fainted') return `<p class="hl-note">Fainted bees wake by themselves after ${LIFE.wakeDays} days, or a working Nurse wakes one a day. Tap a bee to revive it now.</p>`;
        return `<p class="hl-note">Resting: +4 Stamina and +3 Fatigue an hour by day, more at night. Assign sends a bee back to its job now.</p>`;
    }

    // ⭐ = the bee's natural talent (+20% at it). A Named Beast's job is
    // locked by its title: it can't take another job, but (Nov 24 2026, Craft) it can rest.
    // Recuperate keeps its spot; picking its job again sends it back to work.
    function jobSelect(bee, allowed, { blank = '— No job —', mark = [] } = {}) {
        const locked = typeof beeLockedJob === 'function' ? beeLockedJob(bee) : null;
        if (locked) return `<select class="hl-job" data-bee="${esc(bee.id)}" aria-label="${esc(bee.name)}'s job is set by its title. It can rest." title="Set by its title">
            <option value="${locked}"${bee.life && bee.life.recuperate ? '' : ' selected'}>🔒 ${BEE_CLASSES[locked].icon} ${esc(BEE_CLASSES[locked].label)}</option><option value="recuperate"${bee.life && bee.life.recuperate ? ' selected' : ''}>💤 Recuperate (job kept)</option></select>`;
        return `<select class="hl-job" data-bee="${esc(bee.id)}" aria-label="Job for ${esc(bee.name)}">
            <option value="">${blank}</option><option value="recuperate"${bee.life && bee.life.recuperate ? ' selected' : ''}>💤 Recuperate</option>${allowed.map(j => `<option value="${j}"${bee.class === j ? ' selected' : ''}>${BEE_CLASSES[j].icon} ${esc(BEE_CLASSES[j].label)}${bee.talent === j ? ' ⭐' : ''}${mark.includes(j) ? ' ★' : ''}</option>`).join('')}</select>`;
    }
    // Nov 1 2026 (Craft): the moment auto-manage unlocks.
    function unlockedToast() {
        if (!Vault.autoJustUnlocked) return;
        Vault.autoJustUnlocked = false;
        const L = Vault.hiveLeader();
        if (typeof Toast !== 'undefined') Toast.show(`🤖 Auto-manage unlocked! ${L ? L.name + ' is your Manager bee.' : ''}`, 'positive');
    }
    // Nov 17 2026 (Craft): a resting bee says when auto-swap will send it back.
    function returnNote(bee) {
        const L = bee.life || {};
        if (!L.recuperate || bee.class || !Vault.autoSwapUnlocked || !Vault.autoSwapUnlocked()) return '';
        const P = Vault.autoSwapPrefs();
        return P.on ? ` · returns at ⚡${P.returnPct}` : '';
    }
    function beeRow(bee, c, today) {
        const f = beeFeeling(bee, today);
        const lead = Vault.hiveLeader && Vault.hiveLeader();
        const L = bee.life || {};
        const where = isOut(bee) ? ' · out foraging' : '';
        return `<div class="hl-row"><span class="hl-rface" title="${esc(f.key)}">${f.face}</span>
            <button type="button" class="hl-who-btn" data-card="${esc(bee.id)}"><b>${esc(bee.name)}${bee.sex === 'm' ? ' ♂' : ''}${lead && lead.id === bee.id ? ' <span class="wk-lead">🎖 Leader</span>' : ''}</b><small>${esc(f.why)}${returnNote(bee)}${where} · 🍯${Math.round(L.fullness ?? 0)} ⚡${Math.round(L.stamina ?? 0)} ❤️${Math.round(L.health ?? 0)}</small></button>
            <button type="button" class="hl-ren" data-ren="${esc(bee.id)}" aria-label="Rename ${esc(bee.name)}">✏️</button>
            ${!bee.class && Vault.beeMergeStatus && Vault.beeMergeStatus(bee) === 'spare' ? `<a class="hl-ren hl-merge" href="../gacha/gacha.html?pick=${encodeURIComponent(bee.id)}#merge" aria-label="Merge ${esc(bee.name)}">🧬</a>` : ''}${/* Nov 6 2026 (Craft): can't get a job -> merge it */ ''}
            ${jobSelect(bee, jobsFor(bee).filter(j => bee.class === j || !Vault.jobBlock(bee, j)), { mark: c.jobs })}</div>`;   // Nov 1 2026 (Craft): open, talent, free
    }

    // Nov 17 2026 (Craft; approved demo): every comb uses the same cards. The color says how the bee is doing.
    function cardFor(bee, o = {}) {
        if (typeof WorkerCard === 'undefined') return beeRow(bee, { jobs: [] }, todayISO());
        return WorkerCard.html(bee, { job: o.job || bee.class || (bee.life && bee.life.restFrom) || null, ...o });
    }
    const renBtn = (b) => `<button type="button" class="hl-ren" data-ren="${esc(b.id)}" aria-label="Rename ${esc(b.name)}">✏️</button>`;
    function listCard(bee, c, id) {
        const L = bee.life || {};
        if (id === 'fainted') return cardFor(bee, { action: 'revive', label: 'Revive', actClass: 'soft', note: '😵 Fainted. Tap to revive' });
        if (id === 'rest') {
            const from = L.restFrom && BEE_CLASSES[L.restFrom];
            const P = Vault.autoSwapPrefs();
            // Dec 7 2026 (Craft): say the bee's condition in words, then what it needs before it can go back to work.
            const fe = beeFeeling(bee, todayISO());
            const needs = (typeof beeNeeds === 'function' ? beeNeeds(bee) : []).map(n => `${n.need} (${n.value})`);
            const cond = needs.length ? needs.join(', ') : fe.key === 'asleep' ? 'Resting, healthy' : fe.why;
            const note = `${esc(cond)} · ⚡${Math.round(L.stamina ?? 0)} now, back at ⚡${P.returnPct}`;
            // Nov 30 2026 (Craft): every row has the same Assign button now (it was Return / Job here).
            if (from) return cardFor(bee, { job: L.restFrom, ...ASSIGN, note });
            // Nov 24 2026 (Craft; review fix): a title-locked bee rests in place, so it has no restFrom.
            if (bee.class && typeof beeLockedJob === 'function' && beeLockedJob(bee)) return cardFor(bee, { job: bee.class, ...ASSIGN, note });
            return cardFor(bee, { note, extra: renBtn(bee), ...ASSIGN });
        }
        const merge = !bee.class && Vault.beeMergeStatus && Vault.beeMergeStatus(bee) === 'spare' ? `<a class="hl-ren hl-merge" href="../gacha/gacha.html?pick=${encodeURIComponent(bee.id)}#merge" aria-label="Merge ${esc(bee.name)}">🧬</a>` : '';
        const brk = Vault._onBreak && Vault._onBreak(bee) ? `🪀 Play break until ${new Date(L.playUntil).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })}` : '';
        return cardFor(bee, { extra: renBtn(bee) + merge, ...ASSIGN, ...(brk ? { note: brk } : {}) });
    }

    // Nov 30 2026 (Craft; approved demo): Assign. One button on every comb row. It opens a centered pop-up
    // that lists only what this bee can do right now (Vault.assignOptions): its job, Rest, the Cafeteria,
    // the Play Yard, a Nursery bed. It replaces the Return, Rest, Work, Add and Job buttons and the job chips.
    const ASSIGN = { action: 'assign', label: 'Assign' };
    function assignPicker(beeId, done) {
        const bee = Vault.getHiveBees().find(b => b.id === beeId);
        if (!bee) return;
        const L = bee.life || {};
        const TEXT = {
            rest: ['💤', 'Rest', 'Sleep and heal. Its job waits.'],
            cafe: ['🍯', 'Cafeteria', 'Eat a meal. Fullness goes up.'],
            play: ['🪀', 'Play Yard', 'A play break. Happiness goes up.'],
            nursery: ['🛏️', 'Nursery', 'A bed to heal in.']
        };
        const where = L.recuperate ? 'Resting.' : Vault._onBreak(bee) ? 'Playing in the Play Yard.' : bee.class && BEE_CLASSES[bee.class] ? `Working as ${BEE_CLASSES[bee.class].label}.` : 'No job right now.';
        const rows = Vault.assignOptions(beeId).map(o => {
            const info = o.id === 'job' ? BEE_CLASSES[o.job] : null;
            const t = info ? [info.icon, o.back ? `Return to ${info.label}` : info.label, o.back ? 'Back to its job now.' : `Go to work.${bee.talent === o.job ? ' Born for it ⭐' : ''}`] : TEXT[o.id];
            return `<button type="button" class="hl-pick-row hl-as-row" data-assign="${esc(o.id)}"><span class="hl-pick-face" aria-hidden="true">${t[0]}</span><span class="hl-pick-n"><b>${esc(t[1])}</b><small>${esc(t[2])}</small></span></button>`;
        });
        const bg = document.createElement('div');
        bg.className = 'hl-pick-scrim hl-as-scrim';
        bg.innerHTML = `<div class="hl-pick" role="dialog" aria-modal="true" aria-labelledby="hl-as-t">
            <h3 id="hl-as-t">Assign ${esc(bee.name)}</h3>
            <p>${esc(where)}</p>
            <div class="hl-pick-list">${rows.join('') || '<p>Nothing to assign right now.</p>'}</div>
            <button type="button" class="hl-pick-x" data-close>Cancel</button></div>`;
        const close = () => { bg.remove(); document.removeEventListener('keydown', esc_, true); };
        const esc_ = (e) => { if (e.key === 'Escape') { e.stopPropagation(); close(); } };
        bg.addEventListener('click', (e) => {
            if (e.target === bg || e.target.closest('[data-close]')) { close(); return; }
            const pick = e.target.closest('[data-assign]');
            if (!pick) return;
            const r = Vault.assignBee(beeId, pick.dataset.assign);
            if (typeof Toast !== 'undefined') Toast.show(r.text, r.ok ? 'positive' : 'negative');
            close(); if (done) done(r);
        });
        document.addEventListener('keydown', esc_, true);
        document.body.appendChild(bg);
        const first = bg.querySelector('.hl-pick-row') || bg.querySelector('[data-close]'); if (first) first.focus();
    }

    function openRoom(id, opts = {}) {
        const c = COMBS.find(x => x.id === id);
        if (!c) return;
        sheetRoom = id;
        const today = todayISO();
        const all = Vault.getHiveBees().filter(b => b.rarity !== 'Royal');
        const list = all.filter(b => roomOf(b) === id && !beeIsBrood(b));
        const eggs = id === 'nursery' ? all.filter(beeIsBrood) : [];
        const n = nurseCount();

        let html = `<div class="hl-sheet" role="dialog" aria-modal="true" aria-label="${esc(c.name)}">
            <div class="hl-sheet-head"><button type="button" class="hl-x hl-back" aria-label="Back">←</button><span class="hl-sheet-ic">${c.icon}</span><div><h2>${c.name}</h2><small>${c.text}</small></div></div>
            ${roomStats(c, list)}`;
        // Nov 1 2026 (Craft; approved demo): job slots. One bee per open job,
        // talent only. Locked jobs are black outlines: there's more to find.
        const WC = typeof WorkerCard !== 'undefined' ? WorkerCard : null;
        if (c.jobs.length && WC) {
            const open = Vault.hiveOpenJobs();
            const holders = c.jobs.flatMap(j => Vault.jobHolders(j));
            const power = combPower(holders, c.jobs);
            html += `<div class="hl-meter"><span>Comb strength${Vault.combIsRare(id) ? ' · 💎' : ''}</span><span>${power}%</span></div><span class="hl-bar"><i style="width:${power}%;background:${power >= 70 ? '#5fd38a' : power >= 35 ? '#ffcc00' : '#ff5a5a'}"></i></span>`;
            const lead = Vault.hiveLeader();
            html += c.jobs.map(j => {
                if (!open.includes(j)) return '<div class="hl-slot-lock" aria-label="Locked"></div>';
                const info = BEE_CLASSES[j];
                // Nov 3 2026 (Craft; approved demo): a job takes several bees,
                // more as your hive grows. Hexes show filled and empty slots.
                const hs = Vault.jobHolders(j), n = Vault.jobSlots(j);
                const ls = Vault.state.hive.lastSwap;
                const slots = `<span class="hl-slots" aria-label="${hs.length} of ${n}">${Array.from({ length: Math.max(n, hs.length) }, (_, i) => `<i class="${i < hs.length ? 'on' : ''}"></i>`).join('')}</span>`;
                let out = `<h3 class="hl-sub">${info.icon} ${esc(info.label)} · <span class="${hs.length ? 'hl-count' : 'hl-empty'}">${hs.length}/${n}</span></h3>${slots}`;
                out += hs.map(h => {
                    const fresh = ls && ls.in === h.id && ls.job === j && Date.now() - Date.parse(ls.at) < 6 * 3600000;
                    // Nov 24 2026 (Craft; review fix): a title-locked bee resting in its spot gets Work, not Rest again.
                    if (h.life && h.life.recuperate && typeof beeLockedJob === 'function' && beeLockedJob(h)) return WC.html(h, { job: j, ...ASSIGN, note: '💤 Resting. Its job waits for it' });
                    return WC.html(h, { job: j, ...ASSIGN, leader: lead && lead.id === h.id, effect: fresh ? '🔄 Just took over' : '' }).replace('class="wk-card', `class="wk-card${fresh ? ' wk-fresh' : ''}`);
                }).join('');
                // Nov 17 2026 (Craft; approved demo): rested bees that came from this job wait here as Ready.
                const ready = all.filter(b => Vault.beeIsReady(b) && b.life.restFrom === j);
                out += ready.map(b => cardFor(b, { job: j, ...ASSIGN, note: '✅ Rested. Waiting for work' })).join('');
                if (hs.length >= n) return out;
                const fits = all.filter(b => !b.class && !beeIsBrood(b) && !(b.life && (b.life.faintedAt || b.life.recuperate || b.life.nursery)) && !Vault.beeIsReady(b) && Vault.beeFitsJob(b, j)).sort((a, b) => beeJobScore(b, j) - beeJobScore(a, j));
                if (fits.length) return out + fits.map(b => { const after = combPower([...holders, { ...b, class: j }], c.jobs); return WC.html(b, { job: j, effect: `+${after - power}%`, ...ASSIGN }); }).join('');
                return out + (hs.length ? '' : '<p class="hl-note">No bee for this job yet.</p>');
            }).join('');
        } else {
            const T = { rest: ['Recuperating', 'Nobody is recuperating.'], nojob: ['Waiting for a job', 'Nobody is waiting. Every bee has work or is resting.'], fainted: ['Fainted', 'Nobody has fainted.'] }[id] || ['Working here', 'No bees here yet.'];
            html += `<h3 class="hl-sub">${T[0]} (${list.length})</h3>`;
            html += list.length ? list.map(b => listCard(b, c, id)).join('') : `<p class="hl-note">${T[1]}</p>`;
            if (id === 'nojob' && list.length > 1) html += `<a class="hl-inc-link" href="../gacha/gacha.html#merge">🧬 Merge spares ›</a>`;   // Nov 3 2026 (Craft)
        }
        // Nov 21 2026 (Craft): the Grave Comb's lists.
        if (id === 'grave') {
            const q = Vault.graveQueue ? Vault.graveQueue() : [];
            const laid = (Vault.getArchive ? Vault.getArchive() : []).filter(a => a.laidToRest).slice(0, 8);
            html += `<h3 class="hl-sub">⏳ Waiting to be laid to rest · ${q.length}</h3>`;
            html += q.length ? `<p class="hl-note">${q.slice(0, 8).map(t => '✅ ' + esc(t.label)).join('<br>')}${q.length > 8 ? `<br>…and ${q.length - 8} more` : ''}</p>` : '<p class="hl-note">No finished To-Dos older than a week.</p>';
            html += `<h3 class="hl-sub">🪦 Laid to rest</h3>`;
            html += laid.length ? `<p class="hl-note">${laid.map(a => `⚰️ ${esc(a.item && a.item.label)}${a.by ? ' · by ' + esc(a.by) : ''}`).join('<br>')}</p><p class="hl-note"><a href="../history/history.html#archive">Open the Archive ›</a></p>` : '<p class="hl-note">Nothing yet.</p>';
        }
        if (id === 'nursery') {
            const bd = Vault.nurseryBeds();
            const inBed = list.filter(b => b.life && b.life.nursery);
            html += `<h3 class="hl-sub">🛏️ Patients · ${bd.used}/${bd.total} beds</h3>`;   // Nov 17 2026 (Craft): nurses above, patients here
            html += inBed.length ? inBed.map(b => cardFor(b, { note: `${b.life.sickUntil ? 'Sick' : 'Hurt'} · healing in a bed (❤️ ${Math.round(b.life.health)})` })).join('') : '<p class="hl-note">No patients right now.</p>';
        }
        if (id === 'nursery') {
            html += `<h3 class="hl-sub">Eggs (${eggs.length})</h3>`;
            html += eggs.length ? eggs.map(b => {
                const left = broodDaysLeft(b, today, n);
                // Eggs keep everything secret until they hatch (Oct 27 2026).
                const inInc = Vault.state.incubator && (Vault.state.incubator.slots || []).includes(b.id);
                const ready = Vault.isEggReady && Vault.isEggReady(b);
                return `<div class="hl-row is-egg"><span class="hl-rface hl-egg">${typeof EggDesign !== 'undefined' ? EggDesign.forBee(b) : '🥚'}</span><span class="hl-who-btn"><b>${esc(b.name)}</b><small>${inInc ? '🔆 In the incubator' : '🥚 Mystery egg'} · ${ready ? 'ready to hatch!' : `hatches ${left === 1 ? 'tomorrow' : `in ${left} days`}`}</small></span>${ready ? `<button type="button" class="hl-hatch" data-hatch="${esc(b.id)}">🐣 Hatch</button>` : ''}
</div>`;
            }).join('') + '<p class="hl-note">What hatches is a surprise. Name it and pick its job once it hatches.</p>'
                + (typeof Plugins === 'undefined' || Plugins.isEnabled('incubator') ? `<a class="hl-inc-link" href="../../plugins/incubator/incubator.html">🥚 Egg Incubator: hatch eggs faster with your steps ›</a>` : '')
                : '<p class="hl-note">No eggs right now. New bees from the Pollination Chamber, level-ups and skills start here.</p>';
        }
        html += '</div>';

        const fresh = !sheet;
        if (fresh) {
            sheet = document.createElement('div');
            sheet.className = 'hl-sheet-scrim';
            document.body.appendChild(sheet);
            document.addEventListener('keydown', onKey);
        }
        const scroll = sheet.querySelector('.hl-sheet') ? sheet.querySelector('.hl-sheet').scrollTop : 0;
        sheet.innerHTML = html;
        const box = sheet.querySelector('.hl-sheet');
        box.scrollTop = scroll;
        if (!fresh) box.style.animation = 'none';
        sheet.onclick = (e) => {
            if (e.target === sheet || e.target.closest('.hl-x')) { closeRoom(); return; }
            // Nov 30 2026 (Craft): the one Assign button.
            const as = e.target.closest('[data-wk="assign"]');
            if (as) { assignPicker(as.dataset.bee, () => { unlockedToast(); if (opts.onChange) opts.onChange(); if (sheet) openRoom(id, opts); }); return; }
            const hb = e.target.closest('[data-hatch]');
            if (hb) { closeRoom(); AppShell.hatch(hb.dataset.hatch, () => { if (opts.onChange) opts.onChange(); }); }
        };
        sheet.querySelectorAll('.hl-job').forEach(sel => sel.addEventListener('change', () => {
            const bee = Vault.getHiveBees().find(b => b.id === sel.dataset.bee);
            const job = sel.value || null;
            const r = Vault.assignBeeClass(sel.dataset.bee, job);
            if (typeof Toast !== 'undefined' && bee) {
                if (!r) Toast.show(Vault.lastJobError || "That bee can't do that job.", 'negative');
                else Toast.show(job === 'recuperate' ? `💤 ${r.name} is recuperating.` : job ? `${beeIsBrood(r) ? '🥚' : BEE_CLASSES[job].icon} ${r.name} ${beeIsBrood(r) ? 'will be a' : 'is now a'} ${BEE_CLASSES[job].label}.` : `${r.name} has no job.`, 'positive');
            }
            unlockedToast();
            if (opts.onChange) opts.onChange();
            openRoom(id, opts);
        }));
        // ✏️ opens a name box (with 🎲) right under that bee.
        sheet.querySelectorAll('[data-ren]').forEach(btn => btn.addEventListener('click', () => {
            const row = btn.closest('.wk-card, .hl-row');
            const open = row.nextElementSibling && row.nextElementSibling.classList.contains('hl-ren-box');
            sheet.querySelectorAll('.hl-ren-box').forEach(x => x.remove());
            if (open || typeof BeeName === 'undefined') return;
            const bee = Vault.getHiveBees().find(b => b.id === btn.dataset.ren);
            if (!bee) return;
            const box = document.createElement('div');
            box.className = 'hl-ren-box';
            row.after(box);
            BeeName.mount(box, bee, { compact: true, onSaved: () => { if (opts.onChange) opts.onChange(); openRoom(id, opts); } });
            box.querySelector('.bn-in').focus();
        }));
        sheet.querySelectorAll('[data-wk="revive"]').forEach(btn => btn.addEventListener('click', () => {
            const bee = Vault.getHiveBees().find(b => b.id === btn.dataset.bee);
            if (!bee || !opts.onBeeClick) return;
            backTo = id; closeRoom(); opts.onBeeClick(bee);
        }));
        sheet.querySelectorAll('[data-card]').forEach(btn => btn.addEventListener('click', () => {
            const bee = Vault.getHiveBees().find(b => b.id === btn.dataset.card);
            if (!bee || !opts.onBeeClick) return;
            backTo = id;   // Nov 1 2026 (Craft): closing the bee brings you back to this comb
            closeRoom();
            opts.onBeeClick(bee);
        }));
        if (fresh) { const x = sheet.querySelector('.hl-x'); if (x) x.focus({ preventScroll: true }); }
    }
    // ---- one bee's life panel (vitals + Revive / Royal Jelly) ---------------
    function vitalRow(icon, label, value, color) {
        return `<div class="hl-vital"><span>${icon} ${label}</span><span class="hl-bar" role="progressbar" aria-label="${label}" aria-valuenow="${value}" aria-valuemin="0" aria-valuemax="100"><i style="width:${value}%;background:${color}"></i></span><span class="hl-num">${value}</span></div>`;
    }
    function renderPanel(host, bee, onChange) {
        if (!host) return;
        if (!bee || !bee.life) { host.innerHTML = ''; return; }
        const L = bee.life;
        const streak = Vault.getHiveStreak();
        const mood = beeMood(bee, streak);
        const age = beeAgeDays(bee), span = beeLifespan(bee);
        const trait = L.birthTrait && BIRTH_TRAITS[L.birthTrait];
        const mats = (Vault.state.inventory && Vault.state.inventory.materials) || {};
        const drops = mats['honey-drop'] || 0, jelly = mats['royal-jelly'] || 0;
        const faintDays = L.faintedAt ? (daysBetween(L.faintedAt, todayISO()) || 0) : 0;
        if (L.hatchOn) {
            const left = broodDaysLeft(bee, todayISO(), Vault._workers('nurse').length);
            host.innerHTML = `<div class="hl-panel"><div class="hl-panel-head"><b>${esc(bee.name)}</b><span>🥚 Mystery egg</span></div>
                <p class="hl-trait">Still an egg in the Nursery. Hatches ${left <= 1 ? 'tomorrow' : 'in ' + left + ' days'}. What's inside is a secret until then.</p></div>`;
            return;
        }
        host.innerHTML = `<div class="hl-panel${L.faintedAt ? ' is-faint' : ''}">
            <div class="hl-panel-head"><b>${esc(bee.name)}</b><span>${bee.sex === 'm' ? '♂ Male' : '♀ Female'} · ${mood.face} ${mood.label}</span></div>
            ${L.hatchOn ? `<p class="hl-trait">🥚 Still an egg in the Nursery. Hatches ${broodDaysLeft(bee, todayISO(), Vault._workers('nurse').length) <= 1 ? 'tomorrow' : 'in ' + broodDaysLeft(bee, todayISO(), Vault._workers('nurse').length) + ' days'}.</p>` : `<p class="hl-hint" style="margin:0 0 4px">${beeFeeling(bee).face} ${esc(beeFeeling(bee).why)}</p>`}
            ${vitalRow('❤️', 'Health', L.health, '#5fd38a')}
            ${vitalRow('⚡', 'Stamina', L.stamina, '#5aa9ff')}
            ${vitalRow('🥱', 'Fatigue', Math.round(100 - (L.fatigue || 0)), '#ff8a3d')   /* Nov 30 2026 (Craft): full when rested, goes down like the others */}
            ${vitalRow('🍯', 'Fullness', L.fullness, '#ffcc00')}
            ${vitalRow('😊', 'Happiness', L.happiness, '#e58fff')}
            ${LIFE.deathEnabled
                ? `<div class="hl-age">Age: day ${age} of about ${span}${L.royalJelly ? ' · 👑 Royal Jelly' : ''}<span class="hl-bar"><i style="width:${Math.min(100, age / span * 100)}%"></i></span></div>`
                : `<div class="hl-age">Age: ${age} day${age === 1 ? '' : 's'}</div>`}
            ${trait ? `<p class="hl-trait">✨ ${trait.label}: ${trait.text}</p>` : ''}
            ${L.faintedAt ? `<div class="hl-revive"><p><b>😵 Fainted ${faintDays === 0 ? 'today' : faintDays + ' day' + (faintDays === 1 ? '' : 's') + ' ago'}.</b> ${LIFE.deathEnabled ? `After ${LIFE.faintDays} days fainted, ${esc(bee.name)} dies for good.` : `${esc(bee.name)} can't work until revived.`}</p>
                <button type="button" class="hl-btn solid" data-act="revive"${drops < LIFE.reviveCost ? ' disabled' : ''}>Revive · 🍯 ×${LIFE.reviveCost} Honey Drops</button>
                <button type="button" class="hl-btn" data-act="revive-pollen"${(mats.pollen || 0) < LIFE.pollenReviveCost ? ' disabled' : ''}>Revive · 🌼 ×${LIFE.pollenReviveCost} Pollen</button>
                <button type="button" class="hl-btn" data-act="revive-coins"${Vault.getCoins() < LIFE.coinReviveCost ? ' disabled' : ''}>Revive · 🪙 ${LIFE.coinReviveCost} coins</button>
                ${((Vault.getItems() || {})['wake-tonic'] || 0) > 0 ? '<button type="button" class="hl-btn" data-act="revive-tonic">Use a Wake-up Tonic</button>' : ''}
                <small>You have ${drops} Honey Drops. It also wakes up by itself after ${LIFE.wakeDays} days, or sooner with a Nurse.</small></div>` : ''}
            ${LIFE.deathEnabled && !L.royalJelly && !L.faintedAt ? `<div class="hl-actions">${jelly > 0 ? `<button type="button" class="hl-btn" data-act="jelly">👑 Give Royal Jelly (${jelly})</button>` : `<button type="button" class="hl-btn" data-act="craft"${drops < LIFE.jellyCost ? ' disabled' : ''}>👑 Make Royal Jelly · 🍯 ×${LIFE.jellyCost}</button>`}</div>` : ''}
            ${(() => { const n = !L.faintedAt && typeof beeNeeds === 'function' ? beeNeeds(bee) : []; return n.length ? `<p class="hl-trait">⚠️ Needs: ${n.map(x => esc(x.need)).join(' · ')}. Tap Assign on its comb row.</p>` : ''; })()   /* Dec 5 2026 (Craft): Bee Care is gone; what a bee needs shows here */}
            ${bee.rarity !== 'Royal' && !L.faintedAt ? `<div class="hl-actions"><a class="hl-btn" href="../combine/combine.html?a=${encodeURIComponent(bee.id)}">🧬 Combine</a></div>` : ''   /* Dec 5 2026 (Craft): Combine moved here from Bee Care */}
            <p class="hl-hint">Finishing tasks feeds your bees. A good daily streak makes them happy.</p>
        </div>`;
        host.querySelectorAll('[data-act]').forEach(btn => btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const act = btn.dataset.act;
            const r = act.startsWith('revive') ? Vault.reviveBee(bee.id, act === 'revive' ? 'drops' : act.slice(7)) : act === 'jelly' ? Vault.giveRoyalJelly(bee.id) : Vault.craftRoyalJelly();
            if (typeof Toast !== 'undefined') Toast.show(r.ok ? (act.startsWith('revive') ? `💛 ${bee.name} is back on ${bee.sex === 'm' ? 'his' : 'her'} feet.` : act === 'jelly' ? `👑 ${bee.name} will live far longer now.` : '👑 Royal Jelly made.') : r.error, r.ok ? 'positive' : 'negative');
            const fresh = Vault.getHiveBees().find(b => b.id === bee.id);
            renderPanel(host, fresh, onChange);
            if (onChange) onChange();
        }));
    }

    // ---- hive news + counter-raid -----------------------------------------
    function renderNews(host, onChange) {
        if (!host) return;
        const streak = Vault.getHiveStreak();
        const risk = Math.round(raidChance(streak) * 100);
        const fainted = Vault.getHiveBees().filter(b => b.life && b.life.faintedAt);
        const events = Vault.getLifeEvents().slice(0, 8);
        const raidedToday = Vault.state.hive.lastCounterRaid === todayISO();
        host.innerHTML = `<div class="hl-news">
            <div class="hl-stats">
                <span><b>${streak > 0 ? '+' + streak : streak}</b><small>Daily streak</small></span>
                <span class="${risk > 30 ? 'warn' : ''}"><b>${risk}%</b><small>Raid risk / day</small></span>
                <span class="${fainted.length ? 'warn' : ''}"><b>${fainted.length}</b><small>Fainted</small></span>
                ${LIFE.deathEnabled ? `<span><b>${Vault.getFallenBees().length}</b><small>Fallen</small></span>` : `<span><b>${Vault.getHiveBees().filter(b => b.life && !b.life.faintedAt).length}</b><small>Healthy</small></span>`}
            </div>
            <button type="button" class="hl-btn${raidedToday ? '' : ' solid'}" data-act="counter"${raidedToday ? ' disabled' : ''}>⚔️ ${raidedToday ? 'Counter-raid done today' : 'Send a counter-raid'}</button>
            <ul class="hl-events">${events.length ? events.map(e => `<li><span>${new Date(e.at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</span>${esc(e.text)}</li>`).join('') : '<li>Nothing has happened yet. Raids and fainted bees show up here.</li>'}</ul>
        </div>`;
        const btn = host.querySelector('[data-act=counter]');
        if (btn) btn.addEventListener('click', () => {
            const r = Vault.counterRaid();
            if (typeof Toast !== 'undefined') Toast.show(r.ok ? r.text : r.error, r.ok && r.won ? 'positive' : 'negative');
            renderNews(host, onChange);
            if (onChange) onChange();
        });
    }

    return { mountComb, renderPanel, renderNews, zoneOf, roomOf, openRoom, closeRoom, reopenLast, popFace, wantsFace };
})();
