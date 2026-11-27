import { authenticatedUser } from '../lib/auth.mjs';
import { encryptSave } from '../lib/save-crypto.mjs';
import { json, saves, readLatest, validateSave, createBackup, cleanMeta, plain } from '../lib/cloud-store.mjs';
import { withCors } from '../lib/cors.mjs';
import { getMain, setMain } from '../lib/inbox.mjs';   // Nov 1 2026 (Craft): the Android app's own copy calls in
// Is the new copy behind the cloud copy? XP decides; the level decides only when an XP number is missing.
// Unknown on either side (an old save with no numbers) is never "lower".
export function lowerProgress(cloud, mine) {
    if (!cloud || !mine) return false;
    const num = (v) => typeof v === 'number' && Number.isFinite(v);
    if (num(cloud.xp) && num(mine.xp)) return mine.xp < cloud.xp;
    if (num(cloud.level) && num(mine.level)) return mine.level < cloud.level;
    return false;
}
const handler = async (req) => {
    if (req.method !== 'POST') return json({ ok: false, error: 'Method not allowed' }, 405);
    let user;
    try { user = await authenticatedUser(req); } catch { return json({ ok: false, error: 'Identity is unavailable. Please retry.' }, 503); }
    if (!user) return json({ ok: false, error: 'Not signed in' }, 401);
    let body;
    try { body = await req.json(); validateSave(body.data); }
    catch { return json({ ok: false, error: 'Invalid save or save exceeds 4 MB.' }, 400); }
    try {
        const current = await readLatest(user.id);
        // Oct 31 2026 (Craft): one active device at a time. The cloud keeps the
        // id of the device that saved last; another device must take over
        // (open the app, or tap Continue here) before it can save.
        const device = typeof body.device === 'string' && body.device.length <= 80 ? body.device : null;
        const active = current?.data.device || null;
        // Nov 21 2026 (Craft): PHONE IS MAIN. Once a main device is set, only it writes the save. Others send
        // their changes to the inbox (inbox.mjs) for the phone to accept. becomeMain moves "main" here (asked in Settings).
        let main = null;
        try { main = await getMain(user.id); } catch { /* inbox store down: fall back to the old rule */ }
        if (main && device && main.device !== device) {
            if (!body.becomeMain) return json({ ok: false, code: 'not-main', main: { name: main.name, at: main.at }, error: `Your main device (${main.name || 'phone'}) writes your save. Changes here go to it for review.` }, 423);
            main = await setMain(user.id, device, body.deviceName);
        } else if (!main && device && body.becomeMain) main = await setMain(user.id, device, body.deviceName);
        if (active && device && active !== device && !body.takeover && !(main && main.device === device)) return json({ ok: false, code: 'other-device', error: 'Active on another device.' }, 423);
        if (body.revision !== (current?.etag ?? null)) return json({ ok: false, error: 'Cloud progress changed. Resolve the conflict in Settings.' }, 409);
        const meta = cleanMeta(body.meta);
        // Nov 27 2026 (Craft): THE PROGRESS FLOOR. A save that REPLACES another device's copy (a takeover, "use this
        // device's copy", a restore, or a different device than the one that saved last) is refused when it has
        // less XP than the cloud copy, unless the person confirmed it on a screen that shows both levels
        // (confirmLower). So an old copy can never quietly lower a level. The device that saved last is never
        // stopped: unticking a task there lowers XP honestly. Saves with no level/XP recorded are let through.
        const replaces = !!current && (body.takeover || body.preservePrevious || (active && device && active !== device));
        const lower = lowerProgress(current?.data.meta, meta);
        if (replaces && lower && body.confirmLower !== true) {
            let same = false;
            try { same = plain(current.data, user.id) === body.data; } catch { /* unreadable: treat as different */ }
            if (!same) return json({ ok: false, code: 'lower-progress', cloud: { level: current.data.meta.level, xp: current.data.meta.xp, device: current.data.meta.device || null, updatedAt: current.data.updatedAt || null },
                yours: { level: meta.level, xp: meta.xp }, error: 'This copy has less progress than your cloud save. Nothing was replaced.' }, 409);
        }
        const updatedAt = new Date().toISOString();
        const encrypted = encryptSave(body.data, user.id);
        // Backups only before an explicit replace (restore, use this device's
        // copy) or the one-time upgrade of an old unencrypted save. Normal
        // saves and device switches make none (Oct 31 2026: daily backups only).
        if (current && (body.preservePrevious || !current.data.encrypted)) await createBackup(user.id, current.data, 'before-replacement');
        const result = await saves().setJSON(user.id, { encrypted, updatedAt, device: device || active, meta }, current ? { onlyIfMatch: current.etag } : { onlyIfNew: true });
        if (!result.modified || !result.etag) return json({ ok: false, error: 'Cloud progress changed. Resolve the conflict in Settings.' }, 409);
        return json({ ok: true, revision: result.etag, updatedAt, encrypted: true });
    } catch (error) {
        return json({ ok: false, error: error.message.includes('BIZZYBEE_SAVE_KEY') ? error.message : 'Encrypted cloud save failed. Your local progress is retained.' }, 503);
    }
};
export default withCors(handler);
