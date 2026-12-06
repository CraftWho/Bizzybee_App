// Nov 21 2026 (Craft; approved): PHONE IS MAIN. One device (the phone) writes the cloud save. Every other way in
// (the PC copy, Claude through the API, Bixby/voice later) sends CHANGES to an inbox. The main device picks them up:
// Claude's apply by themselves (logged, undoable), the PC's wait for Accept / Reject on the phone.
import { getStore } from '@netlify/blobs';
import { createHash, randomBytes } from 'node:crypto';

export const inbox = () => getStore({ name: 'bizzybee-inbox', consistency: 'strong' });
export const keys = () => getStore({ name: 'bizzybee-api-keys', consistency: 'strong' });
export const MAX_ITEMS = 200;
export const hashKey = (k) => createHash('sha256').update(String(k)).digest('hex');
export const newKey = () => 'bbk_' + randomBytes(24).toString('base64url');
export const validKey = (k) => typeof k === 'string' && /^bbk_[A-Za-z0-9_-]{32}$/.test(k);

// The things the API (and voice) may ask for. Anything else is refused.
export const OPS = ['add', 'complete', 'uncomplete', 'remove', 'update', 'habit'];
export const KINDS = ['daily', 'todo', 'habit', 'quest-task', 'quest'];
// Nov 26 2026 (Craft): the API can ADD A QUEST (with its tasks) and ADD A TASK TO A QUEST.
//   { op: 'add', kind: 'quest', label, objective?, category?: 'main'|'side', deadline?: 'YYYY-MM-DD', focus?: true,
//     sourceUrl?, sourceLabel?, tasks: [{ label, minutes?, difficulty?, module? }] }      (1 to 100 tasks)
//   { op: 'add', kind: 'quest-task', questId | questTitle, label, minutes?, difficulty?, module? }
// A quest can only be added here. Changing or deleting a quest stays in the app.
export const MAX_QUEST_TASKS = 100;
const str = (v, n = 200) => typeof v === 'string' ? v.slice(0, n).trim() : undefined;
const mins = (v) => v != null && Number.isFinite(Number(v)) ? Math.max(1, Math.min(600, Math.round(Number(v)))) : undefined;
function cleanQuest(o) {
    const label = str(o.label);
    if (!label || !Array.isArray(o.tasks) || o.tasks.length > MAX_QUEST_TASKS) return null;
    const tasks = [];
    for (const t of o.tasks) {
        if (!t || typeof t !== 'object') return null;
        const row = { label: str(t.label) };
        if (!row.label) return null;
        const m = mins(t.minutes); if (m) row.minutes = m;
        for (const k of ['difficulty', 'module']) { const v = str(t[k], 120); if (v) row[k] = v; }
        tasks.push(row);
    }
    if (!tasks.length) return null;   // a quest is finished one task at a time: it needs at least one
    const out = { op: 'add', kind: 'quest', label, tasks };
    const objective = str(o.objective, 2000); if (objective) out.objective = objective;
    if (o.category === 'side' || o.category === 'main') out.category = o.category;
    if (typeof o.deadline === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(o.deadline)) out.deadline = o.deadline;
    if (o.focus === true) out.focus = true;
    const url = str(o.sourceUrl, 500);
    if (url && /^https?:\/\//i.test(url)) { out.sourceUrl = url; const sl = str(o.sourceLabel, 120); if (sl) out.sourceLabel = sl; }
    return out;
}
const DAY = /^\d{4}-\d{2}-\d{2}$/;   // Dec 4 2026 (Craft)
export function cleanOp(o) {
    if (!o || typeof o !== 'object' || !OPS.includes(o.op)) return null;
    const kind = o.op === 'habit' ? 'habit' : o.kind;
    if (!KINDS.includes(kind)) return null;
    if (kind === 'quest') return o.op === 'add' ? cleanQuest(o) : null;
    const out = { op: o.op, kind };
    for (const k of ['id', 'label', 'notes', 'difficulty', 'dueDate', 'questId', 'questTitle']) { const v = str(o[k], k === 'notes' ? 2000 : 200); if (v) out[k] = v; }
    if (out.dueDate && !DAY.test(out.dueDate)) delete out.dueDate;   // Dec 4 2026 (Craft): a due date is YYYY-MM-DD or nothing
    if (o.op === 'add' && kind === 'quest-task') {
        if (!out.label || (!out.questId && !out.questTitle)) return null;   // a new task must say which quest it joins
        const mod = str(o.module, 120); if (mod) out.module = mod;
    }
    if (o.minutes != null && Number.isFinite(Number(o.minutes))) out.minutes = Math.max(1, Math.min(600, Math.round(Number(o.minutes))));
    if (o.op === 'habit') out.dir = o.dir === '-' || o.dir === 'down' ? '-' : '+';
    if (o.op === 'update' && o.fields && typeof o.fields === 'object') {
        out.fields = {};
        for (const k of ['label', 'notes', 'difficulty', 'dueDate']) { const v = str(o.fields[k], k === 'notes' ? 2000 : 200); if (v === undefined || (k === 'dueDate' && v && !DAY.test(v))) continue; out.fields[k] = v; }
        if (o.fields.minutes != null && Number.isFinite(Number(o.fields.minutes))) out.fields.minutes = Math.max(1, Math.min(600, Math.round(Number(o.fields.minutes))));
        // Dec 5 2026 (Craft): EDIT A QUEST TASK. It may change its name, difficulty, minutes and part (module). It must say which
        // quest it is in, so two quests with a task of the same name can never be mixed up. A quest task has no notes or due date.
        if (kind === 'quest-task') {
            delete out.fields.notes; delete out.fields.dueDate;
            const mod = str(o.fields.module, 120); if (mod !== undefined) out.fields.module = mod;
            if (!out.questId && !out.questTitle) return null;
            if (!Object.keys(out.fields).length) return null;   // nothing to change
        }
    }
    if (!out.id && !out.label) return null;
    return out;
}
export async function readInbox(userId) { return (await inbox().get(`u/${userId}`, { type: 'json' })) || { items: [] }; }
export async function addToInbox(userId, item) {
    const store = inbox();
    for (let i = 0; i < 3; i++) {
        const cur = await store.getWithMetadata(`u/${userId}`, { type: 'json' });
        const box = cur ? cur.data : { items: [] };
        box.items = [...(box.items || []), item].slice(-MAX_ITEMS);
        const r = await store.setJSON(`u/${userId}`, box, cur ? { onlyIfMatch: cur.etag } : { onlyIfNew: true });
        if (r.modified) return item;
    }
    throw new Error('Inbox busy. Try again.');
}
export async function removeFromInbox(userId, ids) {
    const store = inbox();
    const drop = new Set(ids);
    for (let i = 0; i < 3; i++) {
        const cur = await store.getWithMetadata(`u/${userId}`, { type: 'json' });
        if (!cur) return 0;
        const before = (cur.data.items || []).length;
        const items = (cur.data.items || []).filter(x => !drop.has(x.id));
        const r = await store.setJSON(`u/${userId}`, { ...cur.data, items }, { onlyIfMatch: cur.etag });
        if (r.modified) return before - items.length;
    }
    throw new Error('Inbox busy. Try again.');
}
// Which device is main (the only one that writes the save). Kept with the inbox.
export async function getMain(userId) { return (await inbox().get(`main/${userId}`, { type: 'json' })) || null; }
export async function setMain(userId, device, name) { const m = { device, name: String(name || '').slice(0, 40), at: new Date().toISOString() }; await inbox().setJSON(`main/${userId}`, m); return m; }
