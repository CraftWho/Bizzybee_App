// Nov 26 2026 (Craft): a small tool to use the BizzyBee API from this PC (for Claude chats, or by hand).
// The API key is never typed into a command, a chat or a file in the project. Save it once with
// tools/bb-key.cmd (double-click): it is kept in a file locked to your Windows login, outside the project.
//
//   node tools/bb-api.mjs read                       your save in short (level, dailies, To-Dos, habits, quests)
//   node tools/bb-api.mjs quests                     every quest and its tasks
//   node tools/bb-api.mjs add-quest <file> [--side] [--focus]      a quest from a draft (.md or .json)
//   node tools/bb-api.mjs add-task --quest "Title" --label "Task" [--minutes 30] [--module "Part"] [--difficulty hard]
//   node tools/bb-api.mjs done --label "Task" [--quest "Title"] [--kind daily|todo|quest-task]
//   node tools/bb-api.mjs undo --label "Task" [--quest "Title"] [--kind ...]
//   node tools/bb-api.mjs add todo|daily|habit "Name" [--minutes 15] [--difficulty easy]
//   Add --dry-run to any change to see what would be sent, without sending it.
//
// Changes are queued. The phone applies them the next time BizzyBee is open, logs them as Claude, and each
// one can be undone from the change log.
import { readFileSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const SITE = (process.env.BIZZYBEE_SITE || 'https://bizzybeee.netlify.app').replace(/\/+$/, '');
const KEY_FILE = join(process.env.APPDATA || '.', 'BizzyBee', 'api-key.dat');
const KEY_OK = /^bbk_[A-Za-z0-9_-]{32}$/;

// A quest draft written as Markdown:
//   # Main quest: Title            (or "# Side quest: Title", or just "# Title")
//   **Objective:** one or more lines
//   ## 1. Part name
//   | Task | Minutes |             (a table: first column the task, second the minutes)
//   - Task name (30 min)           (or a list)
export function parseQuestDraft(text) {
    const quest = { label: '', objective: '', category: 'main', tasks: [] };
    let part = null, inObjective = false;
    for (const raw of String(text).replace(/\r/g, '').split('\n')) {
        const line = raw.trim();
        let m;
        if ((m = line.match(/^#\s+(.*)$/))) {
            if (quest.label) continue;
            const t = m[1].trim();
            if (/^side quest\s*:/i.test(t)) quest.category = 'side';
            quest.label = t.replace(/^(main|side)\s+quest\s*:\s*/i, '').replace(/^quest\s*:\s*/i, '').trim();
            continue;
        }
        if ((m = line.match(/^##\s+(.*)$/))) {
            inObjective = false;
            const name = m[1].replace(/^\d+[.)]\s*/, '').trim();
            // Sections that hold notes, not tasks, end the task list.
            part = /^(reading|not checked yet|bizzybee status|notes?|links?)$/i.test(name) ? false : name;
            continue;
        }
        if ((m = line.match(/^\*\*Objective:?\*\*:?\s*(.*)$/i))) { quest.objective = m[1].trim(); inObjective = true; continue; }
        if (inObjective) { if (!line) inObjective = false; else { quest.objective += ' ' + line; } continue; }
        if (part === false) continue;
        if ((m = line.match(/^\|(.+)\|$/))) {
            const cells = m[1].split('|').map(c => c.trim());
            if (!cells[0] || /^:?-{2,}:?$/.test(cells[0]) || /^task$/i.test(cells[0])) continue;
            const minutes = Number((cells[1] || '').replace(/[^\d.]/g, ''));
            quest.tasks.push({ label: cells[0], ...(minutes > 0 ? { minutes: Math.round(minutes) } : {}), ...(part ? { module: part } : {}), ...(cells[2] && /^(trivial|easy|medium|hard)$/i.test(cells[2]) ? { difficulty: cells[2].toLowerCase() } : {}) });
            continue;
        }
        if ((m = line.match(/^(?:[-*]|\d+[.)])\s+(?:\[[ xX]\]\s*)?(.+)$/)) && part !== null) {
            let label = m[1].trim(), minutes = 0;
            const mm = label.match(/\s*[(\[]\s*(\d+)\s*(?:m|min|mins|minutes)\s*[)\]]\s*$/i);
            if (mm) { minutes = Number(mm[1]); label = label.slice(0, mm.index).trim(); }
            if (label) quest.tasks.push({ label, ...(minutes > 0 ? { minutes } : {}), ...(part ? { module: part } : {}) });
        }
    }
    quest.objective = quest.objective.trim();
    return quest;
}
export function questOp(draft, { side = false, focus = false } = {}) {
    const op = { op: 'add', kind: 'quest', label: String(draft.label || draft.title || '').trim(), tasks: (draft.tasks || []).map(t => ({ ...t })) };
    if (draft.objective) op.objective = draft.objective;
    op.category = side || draft.category === 'side' ? 'side' : 'main';
    if (draft.deadline) op.deadline = draft.deadline;
    if (focus || draft.focus === true) op.focus = true;
    if (!op.label) throw new Error('The draft has no title (a line that starts with "# ").');
    if (!op.tasks.length) throw new Error('The draft has no tasks.');
    if (op.tasks.length > 100) throw new Error(`The draft has ${op.tasks.length} tasks. The most for one quest is 100.`);
    return op;
}
export function parseArgs(argv) {
    const flags = {}, rest = [];
    for (let i = 0; i < argv.length; i++) {
        const a = argv[i];
        if (a.startsWith('--')) { const k = a.slice(2); const next = argv[i + 1]; if (next === undefined || next.startsWith('--')) flags[k] = true; else { flags[k] = next; i++; } }
        else rest.push(a);
    }
    return { flags, rest };
}
// Turn a command line into the changes to send. Pure: nothing is read from the cloud and nothing is sent.
export function buildOps(cmd, rest, flags, readFile = (p) => readFileSync(p, 'utf8')) {
    const extra = () => ({ ...(Number(flags.minutes) > 0 ? { minutes: Number(flags.minutes) } : {}), ...(typeof flags.difficulty === 'string' ? { difficulty: flags.difficulty } : {}) });
    if (cmd === 'add-quest') {
        if (!rest[0]) throw new Error('Which file? Example: node tools/bb-api.mjs add-quest my-quest.md');
        const text = readFile(rest[0]);
        const draft = /\.json$/i.test(rest[0]) ? JSON.parse(text) : parseQuestDraft(text);
        return [questOp(draft, { side: !!flags.side, focus: !!flags.focus })];
    }
    if (cmd === 'add-task') {
        if (typeof flags.quest !== 'string' || typeof flags.label !== 'string') throw new Error('Needs --quest "Quest title" and --label "Task name".');
        return [{ op: 'add', kind: 'quest-task', questTitle: flags.quest, label: flags.label, ...(typeof flags.module === 'string' ? { module: flags.module } : {}), ...extra() }];
    }
    if (cmd === 'done' || cmd === 'undo') {
        if (typeof flags.label !== 'string') throw new Error('Needs --label "Task name".');
        const kind = typeof flags.kind === 'string' ? flags.kind : typeof flags.quest === 'string' ? 'quest-task' : 'todo';
        return [{ op: cmd === 'done' ? 'complete' : 'uncomplete', kind, label: flags.label, ...(typeof flags.quest === 'string' ? { questTitle: flags.quest } : {}) }];
    }
    if (cmd === 'add') {
        const kind = rest[0], label = rest[1];
        if (!['todo', 'daily', 'habit'].includes(kind) || !label) throw new Error('Example: node tools/bb-api.mjs add todo "Call the bank" --minutes 10');
        return [{ op: 'add', kind, label, ...extra() }];
    }
    throw new Error(`Unknown command "${cmd}". Open tools/bb-api.mjs to see the list.`);
}

function loadKey() {
    const env = (process.env.BIZZYBEE_API_KEY || '').trim();
    if (KEY_OK.test(env)) return env;
    if (!existsSync(KEY_FILE)) throw new Error('No API key is saved on this PC. Double-click tools\\bb-key.cmd and paste a key made on your phone (Settings > Account & cloud).');
    let out = '';
    try {
        // The file can only be opened by the Windows user who saved it (Windows data protection).
        out = execFileSync('powershell', ['-NoProfile', '-NonInteractive', '-Command',
            "$s = (Get-Content -Raw -LiteralPath $env:BB_KEY_FILE).Trim() | ConvertTo-SecureString; [Runtime.InteropServices.Marshal]::PtrToStringBSTR([Runtime.InteropServices.Marshal]::SecureStringToBSTR($s))"],
            { encoding: 'utf8', env: { ...process.env, BB_KEY_FILE: KEY_FILE }, stdio: ['ignore', 'pipe', 'ignore'] }).trim();
    } catch { throw new Error('The saved API key could not be opened. Double-click tools\\bb-key.cmd and save it again.'); }
    if (!KEY_OK.test(out)) throw new Error('The saved API key does not look right. Double-click tools\\bb-key.cmd and save it again.');
    return out;
}
async function call(body) {
    const res = await fetch(SITE + '/.netlify/functions/api', { method: body ? 'POST' : 'GET', headers: { Authorization: 'Bearer ' + loadKey(), ...(body ? { 'Content-Type': 'application/json' } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}), signal: AbortSignal.timeout(30000) });
    let data = null; try { data = await res.json(); } catch { /* not JSON */ }
    if (!res.ok || !data || !data.ok) throw new Error((data && data.error) || `The API answered ${res.status}.`);
    return data;
}
const describe = (o) => o.kind === 'quest' ? `Add quest "${o.label}" (${o.category}, ${o.tasks.length} tasks, ${o.tasks.reduce((n, t) => n + (t.minutes || 15), 0)} minutes${o.focus ? ', in focus' : ', not in focus'})`
    : o.op === 'add' && o.kind === 'quest-task' ? `Add task "${o.label}" to quest "${o.questTitle}"` : o.op === 'add' ? `Add ${o.kind} "${o.label}"` : `${o.op === 'complete' ? 'Complete' : 'Uncheck'} ${o.kind} "${o.label}"`;

async function main(argv) {
    const { flags, rest } = parseArgs(argv);
    const cmd = rest.shift();
    if (!cmd || cmd === 'help') { console.log(readFileSync(new URL(import.meta.url), 'utf8').split('\n').filter(l => l.startsWith('//')).map(l => l.slice(3)).join('\n')); return; }
    if (cmd === 'read' || cmd === 'quests') {
        const { save, pendingFromClaude } = await call();
        if (!save) { console.log('No cloud save yet.'); return; }
        delete save.name;   // not needed, and never worth printing
        if (cmd === 'quests') { for (const q of save.quests) { console.log(`\n${q.focus ? '* ' : '  '}${q.title}  [${q.category}]  ${q.done}/${q.done + q.open} done  (id ${q.id})`); let mod = null; for (const t of q.tasks || []) { if (t.module !== mod) { mod = t.module; if (mod) console.log(`    ${mod}`); } console.log(`      [${t.done ? 'x' : ' '}] ${t.label}${t.minutes ? ` (${t.minutes} min)` : ''}`); } } }
        else console.log(JSON.stringify({ ...save, quests: save.quests.map(({ tasks, ...q }) => q) }, null, 2));
        if (pendingFromClaude) console.log(`\n${pendingFromClaude} change(s) from Claude are waiting for the phone to open BizzyBee.`);
        return;
    }
    const ops = buildOps(cmd, rest, flags);
    for (const o of ops) console.log(describe(o));
    if (flags['dry-run']) { console.log('\nDry run: nothing was sent.\n' + JSON.stringify({ ops }, null, 2)); return; }
    const r = await call({ ops, note: typeof flags.note === 'string' ? flags.note : '' });
    console.log(`Queued ${r.queued} change(s). The phone applies them the next time BizzyBee is open.`);
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main(process.argv.slice(2)).catch(e => { console.error('BizzyBee API: ' + e.message); process.exit(1); });
