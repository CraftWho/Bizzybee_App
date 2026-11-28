console.log("/// HONEY STORE PROTOCOLS INITIALIZED ///");

// Honey Store (tiles). Same look as Settings/Inventory - page-v2.css.
// Nov 28 2026 (Craft): back to the tiles store from before the Honey Mart game shop
// ("Tiles would be better. Look at how it was before and get back to that state").
// Kept from the Honey Mart so nothing is lost: Sell (half an item's worth), Send as a
// gift, one-time items (Queen's Whistle, Honey Balm) and the "new item" intros.
// STORE_ITEM_CATALOG lives in db.js. Tap an item for its details, Buy and Sell.
// Tap a material at the top to sell it.

function hsMat(id) { return MATERIAL_CATALOG.find(m => m.id === id) || { icon: '', label: id }; }
// What an item costs and how much of that you have (materials or Honey coins).
function hsPrice(item) {
    if (item.price.currency === 'coins') return { icon: '🪙', label: 'Honey coins', have: Vault.getCoins() };
    const m = hsMat(item.price.materialId);
    return { icon: m.icon, label: m.label, have: Vault.getMaterials()[item.price.materialId] || 0 };
}
const hsOwnedOnce = (item) => item.kind === 'unlock' && Vault.ownsUnlock(item.id);
function hsAffordable(item) { return Vault.maxAffordable(item.id) > 0; }
const hsCost = (item) => item.price.amount ? `${hsPrice(item).icon} ${item.price.amount}` : 'Free';

function renderWallet() {
    const m = Vault.getMaterials();
    document.getElementById('store-wallet-panel').innerHTML = `<div class="hs-coins"><b>🪙 ${Vault.getCoins()}</b><small>Honey coins</small></div>` + MATERIAL_CATALOG
        .map(mat => `<button type="button" class="hs-mat" data-mat="${PV2.esc(mat.id)}" aria-label="${PV2.esc(mat.label)}: ${m[mat.id] || 0}"><b>${mat.icon} ${m[mat.id] || 0}</b><small>${PV2.esc(mat.label)}</small></button>`).join('');
}

// Special items: the Identity Card, charms and the one-time items.
function renderIdentityCard() {
    const host = document.getElementById('store-identity-row');
    const list = STORE_ITEM_CATALOG.filter(i => i.kind === 'identity' || i.kind === 'charm' || i.kind === 'unlock');
    if (!list.length) { host.hidden = true; return; }
    host.innerHTML = list.map(item => {
        const p = hsPrice(item);
        const owned = Vault.getItems()[item.id] || 0;
        const sub = hsOwnedOnce(item) ? 'Owned' : `${item.price.amount ? `${p.icon} ${item.price.amount} ${PV2.esc(p.label)}` : 'Free'}${owned ? ` · you have ${owned}` : ''}`;
        return `<button type="button" class="row" data-item="${item.id}">
        <span class="hx big r-${PV2.esc(item.rarity || 'Rare')}">${item.icon}</span>
        <span class="mid"><b>${PV2.esc(item.label)}</b><small>${sub}</small></span>
        <span class="chev">›</span></button>`;
    }).join('');
}

function hsTile(item, items) {
    return `<button type="button" class="tile r-${PV2.esc(item.rarity || 'Common')}${hsAffordable(item) ? '' : ' hs-cant'}" data-item="${item.id}" aria-label="${PV2.esc(item.label)}, costs ${item.price.amount} ${PV2.esc(hsPrice(item).label)}">
            ${items[item.id] ? `<span class="n">×${items[item.id]}</span>` : ''}
            <span class="hx">${item.icon}</span><b>${PV2.esc(item.label)}</b><span class="hs-price">${hsCost(item)}</span></button>`;
}
function renderItemGrid() {
    const items = Vault.getItems();
    document.getElementById('store-held-grid').innerHTML = STORE_ITEM_CATALOG.filter(i => i.kind === 'held').map(i => hsTile(i, items)).join('');
    document.getElementById('store-item-grid').innerHTML = STORE_ITEM_CATALOG.filter(i => i.kind === 'trait').map(i => hsTile(i, items)).join('');
}

function openStoreItem(id) {
    const item = STORE_ITEM_CATALOG.find(i => i.id === id);
    if (!item) return;
    const mat = hsPrice(item);
    const have = mat.have;
    const owned = Vault.getItems()[item.id] || 0;
    const once = hsOwnedOnce(item);
    const ok = hsAffordable(item);
    const sells = owned && item.kind !== 'unlock' ? Vault.sellValue(item.id) : 0;
    const box = PV2.sheet(`
        <div class="head"><span class="hx big r-${PV2.esc(item.rarity || 'Common')}">${item.icon}</span>
            <div><h2>${PV2.esc(item.label)}</h2><small style="color:var(--${PV2.esc(item.rarity || 'Common')})">${PV2.esc(item.rarity || '')}</small> <small>· ${once ? 'you own this one' : `you have ${owned}`}</small></div>
            <button type="button" class="x" data-close aria-label="Close">×</button></div>
        <p>${PV2.esc(item.description)}</p>
        ${once ? '' : `<p>${item.price.amount ? `Costs ${mat.icon} <b style="color:var(--ink)">${item.price.amount} ${PV2.esc(mat.label)}</b>. You have ${have}.` : 'This one is free.'}</p>`}
        <div class="btns">${once ? '' : `<button type="button" class="btn solid" data-buy${ok ? '' : ' disabled'}>${item.price.amount ? 'Buy' : 'Get it'}</button>`}
            ${owned && (item.kind === 'held' || item.kind === 'trait' || item.kind === 'identity') ? '<a class="btn" href="../hive-bees/hive-bees.html">🐝 Use on a bee…</a>' : ''}
            ${sells ? `<button type="button" class="btn" data-sell>Sell 1 · 🪙 ${sells}</button>` : ''}
            ${owned && item.kind === 'held' ? '<button type="button" class="btn" data-gift>🎁 Send as a gift</button>' : ''}</div>
        ${ok || once ? '' : `<p>You need ${item.price.amount - have} more ${PV2.esc(mat.label)}. ${item.price.currency === 'coins' ? 'Every task you finish earns coins.' : 'Foragers bring materials back when you finish tasks.'}</p>`}`, item.label);
    const on = (sel, fn) => { const b = box.querySelector(sel); if (b) b.addEventListener('click', fn); };
    on('[data-buy]', () => handlePurchase(item.id));
    on('[data-sell]', () => {
        const r = Vault.sellOwned(item.id, 1);
        Toast.show(r ? `🪙 Sold 1 ${item.label} for ${r.coins}.` : 'That can\'t be sold.', r ? 'positive' : 'negative');
        renderAll(); openStoreItem(item.id);
    });
    on('[data-gift]', () => openGift(item.id));
}

// Nov 21 2026 (Craft): something new shows what it is and how to use it, once (core/ui/item-intro).
function newItem(id) { if (id && typeof ItemIntro !== 'undefined') setTimeout(() => ItemIntro.bought(id), 700); }

function handlePurchase(itemId) {
    const result = Vault.buyStoreItems(itemId, 1);
    if (!result) {
        if (typeof Toast !== 'undefined') Toast.show('Not enough for that yet.', 'negative');
        return;
    }
    const it = result.item;
    if (typeof Toast !== 'undefined') Toast.show(it.kind === 'unlock' ? `${it.icon} ${it.label} is yours! Your hive will know what to do.`
        : it.kind === 'charm' ? `${it.icon} Bought a ${it.label}! It is used by itself when needed.`
        : it.kind === 'held' ? `${it.icon} Made a ${it.label}! Give it to a Rare-or-better bee from its card.`
        : `${it.icon} Bought ${it.label}! Use it from a bee's card on Hive Bees.`, 'positive');
    renderAll();
    if (it.kind === 'unlock') { PV2.close(); newItem(it.id); return; }
    openStoreItem(itemId);
    if (it.kind === 'held') newItem('held');
}

// Materials: tap one at the top to sell it for Honey coins.
function openMaterial(id) {
    const mat = MATERIAL_CATALOG.find(m => m.id === id);
    if (!mat) return;
    const have = Vault.getMaterials()[id] || 0, each = Vault.sellValue(id);
    const box = PV2.sheet(`
        <div class="head"><span class="hx big">${mat.icon}</span>
            <div><h2>${PV2.esc(mat.label)}</h2><small>you have ${have}</small></div>
            <button type="button" class="x" data-close aria-label="Close">×</button></div>
        <p>${PV2.esc(mat.description || '')}</p>
        ${each ? `<p>Sells for 🪙 <b style="color:var(--ink)">${each}</b> each.</p>
        <div class="btns"><button type="button" class="btn" data-sell${have ? '' : ' disabled'}>Sell 1 · 🪙 ${each}</button></div>` : '<p>This can\'t be sold.</p>'}`, mat.label);
    const b = box.querySelector('[data-sell]');
    if (b) b.addEventListener('click', () => {
        const r = Vault.sellOwned(id, 1);
        Toast.show(r ? `🪙 Sold 1 ${mat.label} for ${r.coins}.` : 'That can\'t be sold.', r ? 'positive' : 'negative');
        renderAll(); openMaterial(id);
    });
}

// 🎁 Send as a gift: pick a friend (you must have added each other) and write
// a line. It arrives in their Mailbox as a letter with the item attached.
async function openGift(itemId) {
    const item = STORE_ITEM_CATALOG.find(i => i.id === itemId);
    if (!item) return;
    const esc = PV2.esc;
    PV2.sheet(`<div class="head"><span class="hx big">${item.icon}</span><div><h2>Send ${esc(item.label)}</h2><small>Finding your friends…</small></div><button type="button" class="x" data-close aria-label="Close">×</button></div>`, 'Send as a gift');
    let list = [];
    try { list = ((await Social.friends()).list || []).filter(f => f.status === 'ok' || f.status === 'hidden'); }
    catch (e) { PV2.close(); Toast.show(e.message || 'Sign in to Cloud sync to send gifts.', 'negative'); return; }
    if (!PV2.isOpen()) return;   // closed while loading
    let to = '';
    const box = PV2.sheet(`<div class="head"><span class="hx big">${item.icon}</span><div><h2>Send ${esc(item.label)}</h2><small>It arrives in their Mailbox.</small></div><button type="button" class="x" data-close aria-label="Close">×</button></div>
        ${list.length ? list.map(f => `<button type="button" class="hm-friend" data-to="${esc(f.code)}" aria-pressed="false">🐝 ${esc((f.card && f.card.owner) || f.name || f.code)}</button>`).join('')
            : '<p>Gifts go to friends who added you back. Add friends on Friends\' hives.</p>'}
        ${list.length ? `<label for="hm-note">NOTE <small>optional</small></label><textarea id="hm-note" maxlength="200" placeholder="A line for them"></textarea>
        <div class="btns"><button type="button" class="btn solid" id="hm-send" disabled>Send 1</button></div>` : '<div class="btns"><a class="btn" href="../friends/friends.html">Friends\' hives</a></div>'}`, 'Send as a gift');
    box.addEventListener('click', async (e) => {
        const f = e.target.closest('[data-to]');
        if (f) { to = f.dataset.to; box.querySelectorAll('[data-to]').forEach(x => x.setAttribute('aria-pressed', String(x === f))); box.querySelector('#hm-send').disabled = false; return; }
        const s = e.target.closest('#hm-send');
        if (!s || !to) return;
        s.disabled = true; s.textContent = 'Sending…';
        try {
            await Social.gift(to, item.id, box.querySelector('#hm-note').value.trim());
            PV2.close();
            Toast.show(`🎁 Sent! It's in their Mailbox.`, 'positive');
            renderAll();
        } catch (err) { Toast.show(err.message || 'Could not send it.', 'negative'); s.disabled = false; s.textContent = 'Send 1'; }
    });
}

// Oct 31 2026 (Craft, from 1.0.7): Egg incubators, bought here with Honey coins.
// Buying one also turns the Egg Incubator page on (menu and Home).
function renderIncubators() {
    const host = document.getElementById('store-incubators');
    if (!host || typeof INCUBATORS === 'undefined' || typeof Vault.getIncubator !== 'function') return;
    const I = Vault.getIncubator();
    host.innerHTML = INCUBATOR_ORDER.map(id => {
        const t = INCUBATORS[id], own = I.owned.includes(id), use = I.tier === id, can = I.coins >= t.price;
        const perks = [`${t.slots} egg slot${t.slots > 1 ? 's' : ''}`, `1 day off per ${t.goal.toLocaleString()} steps`, `Up to ${t.cap} days off a day`,
            t.full && t.happy ? 'Hatchlings start happy and full' : t.full ? 'Hatchlings start full' : null, t.trait ? `+${Math.round(t.trait * 100)}% birth trait chance` : null].filter(Boolean);
        const btn = use ? '<a class="hs-inc-btn" href="../../plugins/incubator/incubator.html">In use · Open</a>'
            : own ? '<a class="hs-inc-btn" href="../../plugins/incubator/incubator.html">Owned · Open</a>'
            : `<button type="button" class="hs-inc-btn gold" data-inc="${id}" ${can ? '' : 'disabled'}>${can ? `Buy · 🪙 ${t.price.toLocaleString()}` : `🪙 ${t.price.toLocaleString()}`}</button>`;
        return `<div class="hs-inc-card${own ? ' owned' : ''}">${typeof IncubatorArt !== 'undefined' ? IncubatorArt.svg({ tier: id, mini: true, eggs: [] }) : '🥚'}
            <div class="mid"><b>${t.icon} ${t.label}</b><ul>${perks.map(x => `<li>${x}</li>`).join('')}</ul>${btn}</div></div>`;
    }).join('');
    host.onclick = (e) => {
        const b = e.target.closest('[data-inc]'); if (!b) return;
        const t = INCUBATORS[b.dataset.inc];
        if (b.dataset.armed !== '1') { b.dataset.armed = '1'; b.textContent = `Tap again to buy`; setTimeout(() => { if (b.isConnected) { b.dataset.armed = ''; renderIncubators(); } }, 3000); return; }
        const r = Vault.buyIncubator(b.dataset.inc);
        if (r.ok && typeof Vault.setPluginEnabled === 'function' && !Vault.isPluginEnabled('incubator')) Vault.setPluginEnabled('incubator', true);
        Toast.show(r.ok ? `${t.icon} ${t.label} bought! Open it to put eggs inside.` : r.error, r.ok ? 'positive' : 'negative');
        if (r.ok) newItem('incubator');
        renderAll();
    };
}

function renderAll() {
    renderIncubators();   // Oct 31 2026 (Craft)
    renderWallet();
    renderIdentityCard();
    renderItemGrid();
}

document.addEventListener('DOMContentLoaded', async () => {
    await Vault.init();
    renderAll();
    document.querySelector('.hs2').addEventListener('click', (e) => {
        const m = e.target.closest('[data-mat]');
        if (m) { openMaterial(m.dataset.mat); return; }
        const t = e.target.closest('[data-item]');
        if (t) openStoreItem(t.dataset.item);
    });
    Waggle.setActions(baseWaggleActions());
});
