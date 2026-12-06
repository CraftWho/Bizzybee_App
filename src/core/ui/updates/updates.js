// What's New + app updates (Oct 27 2026, approved demo).
//  - What's New: shows once after each website update, grouped New /
//    Improved / Fixed, with TRY buttons. Settings › About lists them all.
//  - App updates (Android app only): checks GitHub for a newer APK, then
//    downloads and installs it in the app (native BeeUpdater, app 1.0.6+).
//    Nov 23 2026 (Craft): the repo is public now, so no GitHub token is needed.
//    A saved token is still sent if there is one (it does no harm).
const WHATS_NEW = [
    // Nov 21 2026 (Craft): saves, phone as main, Claude API, voice, hive alerts, Grave Comb.
    { id: 'w4', version: '1.1.0', date: 'Nov 2026',
      new: [
        { icon: '📱', title: 'Your phone is the main device', text: 'Only your phone writes your save. The PC and others send their changes to your phone to Accept or Reject.', href: 'features/settings/settings.html' },
        { icon: '📜', title: 'Change log', text: 'Every change to your save in plain words, who made it, and your level after. Tap Go back to here to undo to any point.', href: 'features/settings/settings.html' },
        { icon: '💾', title: 'Backups, simpler', text: 'One autosave, your last 3 backups (also in Documents/BizzyBee), and a safety copy before anything big.', href: 'features/settings/settings.html' },
        // Nov 24 2026 (Craft): the auto-update switch replaced "Updates wait for you" (now the Off setting).
        // Nov 25 2026 (Craft): one Check for the APK and the app files, on About.
        { icon: '🔁', title: 'One Check for updates', text: 'Settings › About › Check now looks for a new app and for new app files together. One Update button loads what it finds.', href: 'features/settings/settings.html#about' },
        { icon: '🔄', title: 'Updates load by themselves', text: 'The app downloads new app files and restarts by itself, after a safety copy. Turn it off in Settings › About to make updates wait for you.', href: 'features/settings/settings.html#about' },
        { icon: '🤖', title: 'Claude API', text: 'Make a key in Settings › Account & cloud. Claude can read and change your tasks. Every change is logged and undoable.', href: 'features/settings/settings.html' },
        { icon: '🎙️', title: 'Voice and Bixby', text: 'Say "complete gym" or "make stretch a daily". Bixby links and a home-screen Save button.', href: 'features/voice/voice.html' },
        { icon: '🐝', title: 'Hive status bar and alerts', text: 'Your hive and save status in the notification bar, and a heads-up before a bee gets hungry or faints.', href: 'features/settings/settings.html' },
        { icon: '⚰️', title: 'Grave Comb and Play Yard', text: 'Undertakers lay old finished To-Dos to rest for Pollen. Bees with no job play to stay happy.', href: 'features/hive-mind/hive-mind.html' },
        { icon: '👟', title: 'Steps pay as you walk', text: '100 steps is 1 minute and 1 XP. Your goal adds a +25 XP bonus and a prize.', href: 'plugins/incubator/incubator.html' },
        { icon: '📊', title: 'Step stats', text: 'Tap Steps on Home. Under the incubator, open Step stats: today by hour, your streak calendar, history, records and your goal.', href: 'plugins/incubator/incubator.html#steps' },
        { icon: '⚠️', title: 'Signed-out warning', text: 'If the cloud ever signs you out, BizzyBee tells you at once.' },
        // Nov 24 2026 (Craft): honest cloud card, and Delete on backups.
        { icon: '☁️', title: 'Cloud vs this device', text: 'Settings shows level and XP for both copies and who saved the cloud one. No more false "cloud is newer".', href: 'features/settings/settings.html' },
        // Nov 24 2026 (Craft): title-locked bees can rest.
        { icon: '💤', title: 'Named bees can rest', text: 'A bee whose title sets its job, like Grimzy, can Recuperate now. Its job waits for it.', href: 'features/hive-mind/hive-mind.html' },
        // Nov 24 2026 (Craft): one back rule (BBNav in app.js).
        { icon: '⬅️', title: 'Back goes back one page', text: 'After you save or cancel a form, back no longer opens the form again. The phone\'s back key and the ← button now agree.' },
        { icon: '🗑️', title: 'Delete a backup', text: 'Each backup, the safety copy and each cloud backup has a Delete button. It asks first.', href: 'features/settings/settings.html' },
        // Nov 26 2026 (Craft): the Claude API adds quests and quest tasks.
        // Dec 5 2026 (Craft): Bee Care is gone; Tireless trait; Christmas starts Dec 11.
        { icon: '🐝', title: 'Bee Care moved into Hive Life', text: 'Need help now opens Hive Life. Tap a bee there to see what it needs and to Combine it. Assign fixes it.', href: 'features/hive-mind/hive-mind.html?view=life' },
        { icon: '✨', title: 'Workaholic is now Tireless', text: 'Bees with this trait get tired 25% slower while they work.', href: 'features/hive-mind/hive-mind.html?view=life' },
        // Dec 5 2026 (Craft): Claude can edit a quest task you already have.
        // Dec 5 2026 (Craft): each quest task can have its own finish-by day.
        { icon: '📅', title: 'A deadline for each quest task', text: 'Edit a quest and tap the 📅 on a task to give it its own finish-by day. It shows under the task, in red once it is late. Claude can set it too.', href: 'features/quests/quests.html' },
        { icon: '✏️', title: 'Claude can do more', text: 'Claude can edit and delete quest tasks, add links to them, and set tags, steps, repeat days, reminders, a due time and a habit counter. Logged and undoable.', href: 'features/quests/quests.html' },
        { icon: '🗺️', title: 'Claude can add quests', text: 'Ask Claude for a quest and it lands on your phone with every task. It can add a task to a quest you have too. Logged and undoable.', href: 'features/quests/quests.html' },
        // Nov 27 2026 (Craft): the progress floor (save-state.mjs, cloud-sync.js).
        { icon: '🛡️', title: 'Your level is protected', text: 'An older copy can no longer replace a save with more progress by mistake. BizzyBee shows both levels and asks first.', href: 'features/settings/settings.html' },
        // Nov 28 2026 (Craft): raids come a little more often (raidChance in db.js).
        { icon: '🐝', title: 'Assign, and five stat bars', text: 'Every bee in a comb has one Assign button: its job, Rest, Cafeteria, Play Yard or a Nursery bed, only what it can do. Each bee shows Health, Stamina, Fatigue, Fullness and Happiness. Every bar starts full and goes down.', href: 'features/hive-mind/hive-mind.html' },   // Nov 30 2026 (Craft)
        { icon: '🎄', title: 'Christmas look and BizzyBee White', text: 'A Christmas look turns on by itself from Dec 11 to 25, two weeks before Christmas. BizzyBee White is a quick light version of the app: pick it in Themes. Some icons look different in it.', href: 'features/themes/themes.html' },   // Nov 29 2026 (Craft)
        { icon: '🦃', title: 'Thanksgiving look and a clearer Themes page', text: 'A Thanksgiving look turns on by itself on the 4th Thursday of November. Themes now has one switch for holiday looks, and a Look button to see each one.', href: 'features/themes/themes.html' },   // Nov 28 2026 (Craft)
        { icon: '🏆', title: 'Guide achievements', text: 'Read the Guide and finish tutorials to earn coins, Pollen, tickets and a new title. Press Claim on the Guide page.', href: 'features/guide/guide.html' },   // Nov 28 2026 (Craft)
        { icon: '🔴', title: 'Red dots that matter', text: 'Tickets no longer light the menu dot. It now lights for a skill reward, a Guide achievement to claim, the daily bonus, a bee that needs help, a raid, an egg ready to hatch or an update.' },   // Nov 28 2026 (Craft)
        { icon: '🏪', title: 'The Honey Store is back', text: 'The store shows tiles again. Tap one to buy, sell or send it as a gift. Tap a material at the top to sell it.', href: 'features/honey-store/honey-store.html' },   // Nov 28 2026 (Craft)
        { icon: '⚔️', title: 'Raids come a little more often', text: 'The hive is attacked a bit more often. It is still random, and a good streak still lowers the risk.', href: 'features/hive-mind/hive-mind.html' },
        // Nov 27 2026 (Craft): the "Which save do you want?" screen was deleted (cloud-sync.js).
        { icon: '🏆', title: 'Most progress is kept', text: 'When two copies differ, the one with the most XP is kept by itself. No more "Which save?" question. The other copy stays in Backups.', href: 'features/settings/settings.html' },
      ],
      // Nov 26 2026 (Craft): two cloud fixes before more people join (cloud-sync.js).
      fixed: [
        { icon: '☁️', title: 'A second device stays quiet', text: 'A browser beside your phone loads your save once. It no longer asks the cloud again every 30 seconds.' },
        { icon: '🤖', title: 'Changes land once', text: 'A change from Claude, voice or another device can no longer be applied twice on a weak signal.' },
        // Dec 3 2026 (Craft): invite link and onboarding buttons.
        { icon: '✉️', title: 'Invite links ask for a password', text: 'A new person who taps their invite now sees "Pick a password". Before, they landed on a sign-in form with no way in.' },
        { icon: '🔘', title: 'Onboarding buttons can be read', text: 'Create, Add To-Do, That\'s me and the other gold buttons in the egg story now show their words.' },
        // Dec 4 2026 (Craft): boredom off, rested bees return, reminder fix.
        { icon: '🐝', title: 'No more job boredom', text: 'A bee only has one job, so getting bored of it made no sense. Bees no longer get bored after 5 days at work.' },
        { icon: '🔄', title: 'Rested bees come back', text: 'A bee you send to rest now goes back to its job by itself once it is rested, taking the place of the most tired worker there.' },
        { icon: '⏰', title: 'Start My Day reminder', text: 'The reminder no longer rings after you already reviewed your day.' },
        // Dec 4 2026 (Craft): eggs waiting sit under the incubator.
        { icon: '🥚', title: 'Eggs waiting, right under the incubator', text: 'In the Egg Incubator the eggs you can put inside now show straight under the machine, so you do not scroll past the step stats first.' },
        // Dec 5 2026 (Craft): Look & feel with the right hand on.
        { icon: '✋', title: 'Look & feel works with the right hand on', text: 'With Buttons on: Right, the choices below it (Save and Delete at, presets, fonts, colors) did nothing when tapped. They work now.' },
        // Dec 5 2026 (Craft): update check and sign-in box fixes.
        { icon: '🛠️', title: 'Updates can finish again', text: 'The "File check failed" update error on the phone is fixed: the site no longer rewrites page links after it is built, so every downloaded file matches. The sign-in box also opens above the top bar now.' },
        // Dec 4 2026 (Craft): Save and Delete at the bottom, Been here before.
        { icon: '💾', title: 'Save and Delete at the bottom', text: 'New choice in Settings › Look & feel: put Save and Delete at the top (as before) or in a bar at the bottom of the create and edit screens. Save follows your Left or Right hand setting.' },
        // Dec 4 2026 (Craft): Been here before.
        { icon: '👋', title: 'Been here before?', text: 'A new button at the top left of the egg story skips all of it. It only asks your name and male or female, then opens your hive.' },
        // Dec 4 2026 (Craft): skip buttons in the egg story.
        { icon: '⏭️', title: 'Skip in the egg story', text: 'The opening note, the 3:00 stretch timer and the sealed-cell wait each have a Skip button. The egg now says "Touch and hold the egg".' },
      ] },
    { id: 'w3', version: '1.0.5', date: 'Nov 2026',
      new: [
        { icon: '🥚', title: 'Egg Incubator', text: 'A plugin. Your steps and dailies hatch eggs faster.', href: 'plugins/incubator/incubator.html' },
        { icon: '🐣', title: 'Tap to hatch', text: 'Ready eggs wait for you. Tap to crack them open and meet your bee.', href: 'features/home/home.html' },
        { icon: '⏱️', title: 'Bees live hour by hour', text: 'Work drains stats by job. Everyone sleeps 10 PM to 7 AM.', href: 'features/hive-bees/hive-bees.html' },
        { icon: '🛏️', title: 'Nursery beds', text: 'Sick and hurt bees heal 4× faster in a bed.', href: 'features/hive-bees/hive-bees.html' },
        { icon: '🎒', title: 'Held items', text: 'Rare bees and up hold items from the Honey Store.', href: 'features/honey-store/honey-store.html' },
        { icon: '📘', title: 'Eve and the Guide', text: 'Eve is your coach. The Guide shows every feature, new ones first.', href: 'features/guide/guide.html' },
        { icon: '🎃', title: 'Themes and Halloween', text: 'Settings › Themes. Halloween turns on by itself on Oct 31, icon and all.', href: 'features/themes/themes.html' },
        { icon: '🤝', title: "Friends' hives", text: 'Swap hive codes and visit each other\'s Hive Mind. Look only.', href: 'features/friends/friends.html' },
        { icon: '📬', title: 'Mailbox', text: 'Letters from the creator. React and connect.', href: 'features/mailbox/mailbox.html' },
        // Nov 1 2026 (Craft): Batch 13 (B).
        // Nov 7 2026 (Craft): Revives and Honey Balm.
        { icon: '💛', title: 'Easier revives', text: 'Fainted bees now wake by themselves after 2 days, or after 1 day with a working Nurse. Quick revives cost 5 Honey Drops, 15 Pollen or 50 coins. The Honey Mart sells a Wake-up Tonic.' },
        { icon: '🍯', title: 'Free Honey Balm', text: 'Get it free in the Honey Mart (Special). The first time any bee or your Queen would faint, it heals your whole hive to full. One per hive. Common bees can now hold one food or healing item.' },
        // Nov 9 2026 (Craft): Hive jobs overhaul.
        { icon: '🐝', title: 'Every job opens by Lv 5', text: 'Only the Undertaker waits for Lv 17. Every job has at least 2 slots, then 3 at Lv 10, 4 at Lv 20 and 5 at Lv 35. Every adult female can work.', href: 'features/hive-mind/hive-mind.html' },
        { icon: '🚑', title: 'Four new jobs', text: 'Rescue Team carries hurt bees to Nursery beds. Fanner and Wax Maker help the Honey Factory and Workshop. Receiver runs the Cafeteria.', href: 'features/hive-mind/hive-mind.html' },
        { icon: '🍽️', title: 'Cafeteria, No Job and Fainted', text: 'Hungry bees eat at the Cafeteria for 1 stored honey. Rest sends a bee to Recuperate, then to No Job when healed. Fainted bees have their own comb.', href: 'features/hive-mind/hive-mind.html' },
        { icon: '🍯', title: 'Honey Factory', text: 'Honey Store is now Honey Factory. Its bar is Stored honey, a real stock that Honey Makers and Fanners fill.', href: 'features/hive-mind/hive-mind.html' },
        { icon: '🧬', title: 'Clearer Combine', text: 'Rows show sex, job and why a bee is spare. Tap a name or Card for a quick info sheet. A merge is always female, with a 1 in 10 chance of a Rare male Drone.', href: 'features/gacha/gacha.html' },
        { icon: '🎃', title: 'Claim your Grimzy', text: 'The Halloween bee is open again in the Mailbox until Nov 16. One each.', href: 'features/mailbox/mailbox.html' },
        { icon: '🛏️', title: 'Smart Rest button', text: 'Heal sends a hurt bee to the Nursery, Eat sends a hungry one to the Cafeteria, Rest sends a tired one to Recuperate. Recuperate no longer feeds bees.', href: 'features/hive-mind/hive-mind.html' },
        { icon: '🍯', title: 'Connected combs', text: 'The hive combs now touch, like the Skills tree.', href: 'features/hive-mind/hive-mind.html' },
        // Nov 7 2026 (Craft): Nursery by Lv 5.
        { icon: '🛏️', title: 'Nursery opens by Lv 5', text: 'The Nursery used to open late if your first bee had a different talent. Now it always opens by Lv 5.' },
        // Nov 7 2026 (Craft): Batch 24.
        { icon: '🎨', title: 'XP buffs and debuffs', text: 'No more negative XP. A fainted Queen now means −20% XP for 1 hour, and the whole XP bar changes color until it ends. No coins or XP are lost.', href: 'features/home/home.html' },
        // Nov 7 2026 (Craft): Batch 23.
        { icon: '🛟', title: 'Recover my account', text: 'On the egg screen, a small link opens Settings so you can get your cloud save back. It does not hatch or skip the egg.', href: 'features/settings/settings.html' },
        // Nov 6 2026 (Craft): Batch 22.
        { icon: '🎯', title: 'Real hours toward 10,000', text: 'Only time you log counts, everywhere: skills, levels, paths and titles. Nothing takes it away. Fill in later, an Archive for deleted tasks and a Change log in History.', href: 'features/dashboard/dashboard.html' },
        { icon: '🟥', title: 'XP debt shows on the bar', text: 'If penalties drop you below your level\'s start, the bar shows it in red with how much to recover.', href: 'features/home/home.html' },
        { icon: '🧬', title: 'Merge stuck bees first', text: 'The merge list puts bees that can\'t get a job first, weakest first. Tap 🧬 next to a stuck bee in the Rest Comb.', href: 'features/gacha/gacha.html' },
        // Nov 6 2026 (Craft): Batch 21.
        { icon: '🃏', title: 'Skills back on cards', text: 'Resting bees show their talent\'s skill again, dimmed until they work.', href: 'features/hive-bees/hive-bees.html' },
        { icon: '⚔️', title: 'Hive Defense (practice)', text: 'A new plugin: a hex battle with your own bees. Turn it on in the Plugin Hub.', href: 'plugins/hive-defense/hive-defense.html' },
        // Nov 3 2026 (Craft): Batch 20.
        { icon: '🧬', title: 'Merge picker', text: 'Combine shows bees by talent, marks spares and full jobs, weakest first. Rest Comb links straight to it.', href: 'features/gacha/gacha.html' },
        // Nov 3 2026 (Craft): Batch 19.
        { icon: '🐝', title: 'More bees at work', text: 'Each job takes more bees as your hive grows. Merges can bring a talent your hive is missing.', href: 'features/hive-mind/hive-mind.html' },
        // Nov 2 2026 (Craft): Batch 18.
        { icon: '🔢', title: 'Website version updates itself', text: 'Settings › About shows the date, batch and code of the version you are on.', href: 'features/settings/settings.html' },
        // Nov 2 2026 (Craft): Batch 17.
        { icon: '✋', title: 'Left or right hand', text: 'Settings › Look & feel: put check boxes and + / − on your thumb\'s side.', href: 'features/settings/settings.html' },
        { icon: '🐝', title: 'Element bees', text: 'Water, Fire, Wind and Earth bees each have their own look.', href: 'features/hive-bees/hive-bees.html' },
        // Nov 1 2026 (Craft): Batch 14.
        { icon: '📯', title: 'Something new in the Honey Mart', text: 'Look in the Special pocket.', href: 'features/honey-store/honey-store.html' },
        { icon: '📅', title: 'Quest deadlines remind you', text: 'Smart Notifications now cover Quests with a deadline.' },
        { icon: '👸', title: 'Eve and Adam, for real', text: 'Your own Queen or King pops up on Home.' },
        { icon: '🍯', title: 'Honey Mart', text: 'The store is a real shop now: Buy, Sell, pockets and a quantity box. Send bee items to friends; gifts arrive in the Mailbox.', href: 'features/honey-store/honey-store.html' },
        { icon: '👸', title: 'Eve on Home', text: 'Bees that need help no longer push your Home apps down. Eve pops up instead.' },
        { icon: '📌', title: 'Your Home, your tiles', text: 'Hold a tile to remove or add pages. Hold a page in the menu to pin it.', href: 'features/home/home.html' },
        { icon: '🎁', title: 'Title perks', text: 'A special title you wear adds a little to every Daily bonus.', href: 'features/titles/titles.html' },
        { icon: '🐝', title: 'A growing hive', text: 'New parts of your hive open as you level up. Each job needs a bee with the right talent.', href: 'features/hive-mind/hive-mind.html' },
        { icon: '💎', title: 'Thumb pad', text: 'Hold the gold ＋ to pull out a pad you can put anywhere: Back, Home, Dailies, New, To-Dos, Habits.' },
        { icon: '📅', title: 'Add to calendar, set alarm', text: 'On To-Dos with a due date and Quests with a deadline. Quests can have a deadline now.', href: 'features/todos/todos.html' },
        { icon: '💻', title: 'Terminal commands', text: 'ls, cd, find, grep, pipes and Tab. Revert puts your save back.', href: 'plugins/terminal/terminal.html' },
        // Nov 1 2026 (Craft): Batch 13, back from 1.0.7.
        { icon: '🕘', title: 'Quest history', text: 'Every quest shows what you finished, day by day, with time and XP.', href: 'features/quests/quests.html' },
        { icon: '🔤', title: 'Text presets and fonts', text: 'Settings › Look & feel: Easy read, Big & bold, Compact, and a font for reading.', href: 'features/settings/settings.html' },
        { icon: '💡', title: "Tips: Don't show again", text: "Hide one page's tips for good. Got it now only hides them until you reopen the app." },
        { icon: '🐝', title: 'Smoother bees', text: 'Hive Life bees walk and buzz more naturally, out of step with each other.' },
        { icon: '📖', title: 'Dictionary links to MDN', text: 'Terms link to MDN, the free open-source web reference.' },
        // Nov 1 2026 (Craft): Batch 12.
        { icon: '🎃', title: 'Grimzy', text: 'The numbered Halloween 2026 bee. Only 50 exist, sent as gifts with a letter.', href: 'features/mailbox/mailbox.html' },
        { icon: '⚙️', title: 'Settings in groups', text: 'A short list of groups instead of one long page, with search and red dots for anything that needs you.', href: 'features/settings/settings.html' },
        { icon: '🎃', title: 'Halloween is for Oct 31', text: 'The Halloween look turns on by itself on Halloween. The rest of the year it is BizzyBee.' },
        // Nov 1 2026 (Craft): Batch 11.
        { icon: '📲', title: 'Android: runs from your phone', text: 'The app keeps its own copy and downloads only what changed in each update. Faster, and less internet.' },
        // Nov 1 2026 (Craft): Batch 10.
        { icon: '🎁', title: 'Daily bonus', text: 'Open the app each day to move along a 7-day week of rewards. Day 7 gives a Gacha ticket.', href: 'features/home/home.html' },
        { icon: '🛟', title: 'Contact support', text: 'Something wrong? Settings › Contact support. You get a reply by email.', href: 'features/support/support.html' },
        { icon: '🔥', title: 'Streaks: 5 of anything', text: 'A day counts toward your streak once you finish 5 tasks: any mix of dailies, To-Dos and quest tasks. You don\'t have to finish everything. Every Sunday with a 7+ day streak: +75 XP.', href: 'features/home/home.html' },
        // Oct 31 2026 (Craft): Batch 9.
        { icon: '💬', title: 'Quicker messages', text: 'Messages go away after 2.5 seconds, or tap anywhere to close them.' },
        { icon: '🔤', title: 'New font', text: 'Courier Prime, built into the app, so it looks the same on every phone and computer.' },
        { icon: '📅', title: 'Calendar: only the big stuff', text: 'Your calendar now gets your own events and Hard To-Dos with a due date. Dailies, habits and small To-Dos stay off it.' },
        { icon: '🔁', title: 'Habitica fix', text: 'Dailies no longer show as done at midnight when Habitica hasn\'t started its new day yet.' },
        { icon: '🏅', title: 'Ranks & Titles', text: 'A ladder of every level, each with its own badge, opening at yours. Earn titles and equip one next to your rank. Past 50, a Tier every 5 levels.', href: 'features/titles/titles.html' },
        { icon: '☑️', title: 'Tick steps while editing', text: 'Check off checklist steps on the To-Do and Daily edit screens.', href: 'features/todos/todos.html' },
        { icon: '🥚', title: 'Incubators in the Honey Store', text: 'Buy an Egg Incubator with Honey coins, no plugin needed.', href: 'features/honey-store/honey-store.html' },
        { icon: '🆕', title: 'Mailbox updates', text: 'A new Updates tab lists every What\'s New.', href: 'features/mailbox/mailbox.html' },
        // Oct 31 2026 (Craft): Batch 7, the card binder.
        { icon: '💿', title: 'Hive Bees is your card binder', text: 'Cover Flow like the old iPod: drag, flick, or spin the click wheel. Sort, search, or switch to a grid of cards.', href: 'features/hive-bees/hive-bees.html' },
        { icon: '💭', title: 'Card memories', text: 'Rare and better cards remember how they came to you and the last task you finished. Flip the big card.', href: 'features/hive-bees/hive-bees.html' },
        { icon: '📏', title: 'New card stats', text: 'Height, Resistance and Recovery on every card. Jobs are set in the Hive Mind now.', href: 'features/hive-bees/hive-bees.html' },
        // Oct 31 2026 (Craft): Batch 6, Progress (from 1.0.6).
        { icon: '🕘', title: 'History', text: 'Everything you finished, day by day. Tap one to open it.', href: 'features/history/history.html' },
        { icon: '📊', title: 'Home stats', text: 'Weather and steps (Android app) join the stat strip. XP today and Done today now always match.', href: 'features/home/home.html' },
        { icon: '⬆️', title: 'Claim on the Dashboard', text: 'Level up ready? Claim it on the Dashboard too.', href: 'features/dashboard/dashboard.html' },
        { icon: '🔖', title: 'Serial numbers', text: 'Every bee card has its own serial number that never changes.', href: 'features/hive-bees/hive-bees.html' },
        { icon: '📇', title: 'Skill lines', text: 'KeeperDex skills now say what they do.', href: 'features/keeperdex/keeperdex.html' },
        { icon: '✨', title: 'Shiny cards', text: 'Rare and better cards catch the light as you tilt your phone.', href: 'features/hive-bees/hive-bees.html' },
        { icon: '🃏', title: 'KeeperDex cards flip', text: 'Cards you haven\'t found are greyed out and face-down. Tap a found card to see it big and flip it.', href: 'features/keeperdex/keeperdex.html' },
        // Oct 31 2026 (Craft): Batch 5, Skills (from 1.0.6, with ask-first).
        { icon: '🌱', title: 'Skills honeycomb', text: 'Each skill is a cell with its own path of milestones and rewards. A red dot means a reward is waiting.', href: 'features/skills/skills.html' },
        { icon: '💡', title: 'Smart skills', text: 'Plain words count: "Go for a run" counts toward Fitness. Skills count time or times done. Time is optional.', href: 'features/skills/skills.html' },
        { icon: '📖', title: 'Asks first', text: 'A new tag next to a skill asks before it goes in your Dictionary. New everyday skills ask too.', href: 'plugins/dictionary/dictionary.html' },
        { icon: '🔀', title: 'Merge skills', text: 'Join two look-alike skills, with Undo. A backup is made first.', href: 'features/skills/skills.html' },
        // Oct 31 2026 (Craft): Colony renamed Hive Mind everywhere.
        { icon: '🐝', title: 'Colony is now the Hive Mind', text: 'One name everywhere: Hive Mind and Hive Bees. Your bees, tickets and settings moved over by themselves.', href: 'features/hive-mind/hive-mind.html' },
        // Oct 31 2026 (Craft): ranks.
        { icon: '🎖️', title: 'Ranks', text: 'A rank and badge every 5 levels, Tiers after 50. Press Rank up on Home for tickets, materials and an egg.', href: 'features/home/home.html' },
        { icon: '📖', title: 'Richer Dictionary', text: 'Full term, code, examples, picture, MDN and W3Schools links.', href: 'plugins/dictionary/dictionary.html' },
      ],
      improved: [
        { icon: '🌅', title: 'Start My Day every morning', text: 'Even on a perfect day. See what you did and today\'s plan.' },
        { icon: '🩹', title: 'Hurt levels', text: 'Hurt, Badly hurt and Severely hurt replace Injured.' },
        { icon: '💤', title: 'Recuperate', text: 'A job with no work. Eat, sleep and heal.' },
        { icon: '🆘', title: 'Bee needs help', text: 'Home says exactly what each bee needs.' },
        { icon: '⬆️', title: 'Swipe up to go Home', text: 'Swipe up on the gold + button.' },
        // Oct 30 2026 (Craft): Terminal clear today.
        // Oct 31 2026 (Craft): Batch 1, stability.
        { icon: '📱', title: 'One device at a time', text: 'The device you open becomes active. Others show "Continue here", so saves never fight.' },
        { icon: '🗄️', title: 'Daily backups', text: 'One cloud backup a day, last 4 days kept. No more backups every few minutes.' },
        { icon: '🔔', title: 'Notifications in the app', text: 'Reminders ring in the Android app. The website no longer sends them.' },
        // Oct 31 2026 (Craft): speed.
        { icon: '⚡', title: 'Faster app', text: 'Pages load from your phone after the first visit, and the app opens offline.' },
        { icon: '🧹', title: 'Clear today', text: 'Terminal: type clear today to undo today\'s check-offs, XP and level.', href: 'plugins/terminal/terminal.html' },
      ],
      fixed: [
        // Nov 2 2026 (Craft): Batch 19.
        { icon: '🔐', title: 'Signing in on a new phone', text: 'Your hive loads before anything else. No more egg for an account that already has a hive.' },
        { icon: '👣', title: 'Steps', text: 'Now counts your whole day.' },
        // Oct 31 2026 (Craft): Batch 2.
        { icon: '🌙', title: 'Evening quest tasks', text: 'Quest tasks done after 8 PM now count on today, not tomorrow.' },
        { icon: '🎁', title: 'Fair rewards', text: 'A quest pays its loot once. Each task rolls materials once a day.' },
        { icon: '◀️', title: 'Back button', text: 'Goes back one page, not all the way Home.' },
        { icon: '🌤️', title: 'Header', text: 'The weather was removed from the header.' },
      ] },
    { id: 'w2', version: '1.0.4', date: 'Nov 2026',
      new: [
        { icon: '🔔', title: 'Notifications page', text: 'Everything that can remind you, in one place. See what\'s coming up.', href: 'features/notifications/notifications.html' },
        { icon: '👆', title: 'Tap a notification to open it', text: 'It opens that daily, To-Do or habit, and it glows.' },
        { icon: '🌅', title: 'Start My Day and habit reminders', text: 'A morning prompt, and a nudge for habits you haven\'t tapped.', href: 'features/notifications/notifications.html' },
        { icon: '🌧️', title: 'Live sky on the Hive Mind', text: 'Real day and night, sun, moon, clouds, rain, snow and storms.', href: 'features/hive-mind/hive-mind.html' },
        { icon: '🌤️', title: 'Weather in the header', text: 'A small animated icon and the temperature.', href: 'features/settings/settings.html#weather' },
        { icon: '✨', title: 'Done today', text: 'Tap XP today on Home to see everything you finished today.', href: 'features/home/home.html' },
        { icon: '🌱', title: 'Pick your skills', text: 'Choose what you\'re working on. Normal task names count toward it.', href: 'features/dashboard/dashboard.html' },
        { icon: '🔐', title: 'Face or fingerprint unlock', text: 'In the Android app, next to your App Lock PIN.', href: 'features/account-security/account-security.html' },
        { icon: '📅', title: 'Your phone calendar', text: 'Phone events in Calendar, and To-Do due dates in your phone.', href: 'features/settings/settings.html#phone-features' },
      ],
      improved: [
        { icon: '🔄', title: 'Cloud sync combines both copies', text: 'No more "both copies have changes". The newest change to each task wins.' },
        { icon: '🔥', title: 'Current streak on Home', text: 'Days in a row with every daily done.' },
        { icon: '💤', title: 'Resting bees eat', text: 'Bees in the Rest Comb fill back up.' },
      ],
      fixed: [] },
    { id: 'w1', version: '1.0.4', date: 'Oct 2026',
      new: [
        { icon: '🔔', title: 'Phone reminders', text: 'In the Android app. Work offline, with Done and Snooze on the alert.', href: 'features/settings/settings.html#phone-features' },
        { icon: '🌙', title: 'Evening check-in', text: '"3 dailies left today" at a time you pick. Works on the website too.', href: 'features/settings/settings.html#phone-features' },
        { icon: '🧠', title: 'Smart Notifications (beta)', text: 'Hard tasks and close deadlines keep after you.', href: 'features/settings/settings.html#phone-features' },
        { icon: '🔊', title: 'Alert sounds and rhythms', text: 'Pick your reminder sound, alarm sound and vibration rhythm.', href: 'features/settings/settings.html#phone-features' },
        { icon: '👟', title: 'Steps', text: 'From Health Connect. "Walk 8000 steps" dailies finish themselves.', href: 'features/settings/settings.html#permissions' },
        { icon: '🌦️', title: 'Weather on Home', text: 'Your area or a city you pick.', href: 'features/settings/settings.html#weather' },
        { icon: '📷', title: 'Profile photo', text: 'Tap your picture to take or choose a new one.', href: 'features/profile/profile.html' },
        { icon: '💾', title: 'Phone backups', text: 'A copy of your save goes to a folder you pick, once a day.', href: 'features/settings/settings.html#permissions' },
        { icon: '🛡️', title: 'Permissions', text: 'Asked only when a feature needs it. See them all in Settings.', href: 'features/settings/settings.html#permissions' },
        { icon: '⬆️', title: 'App updates', text: 'The Android app tells you when an update is out, and updates itself.', href: 'features/settings/settings.html#about' },
        { icon: '🛠️', title: 'Projects plugin', text: 'All your builds in one gallery.', href: 'features/plugin-hub/plugin-hub.html' },
        { icon: '✦', title: 'Prestige Tiers', text: 'Level 50 is the top. Then come Tiers.' },
        { icon: '💡', title: 'Hints and the Hive Coach', text: 'Tips on every page, and help when a task keeps getting missed.' },
        { icon: '⏰', title: 'To-Do deadline time', text: 'Give a To-Do a time. Smart Notifications count down to it.', href: 'features/todos/create-todo.html' },
      ],
      improved: [
        { icon: '↓', title: 'Pull down to refresh', text: 'And the app syncs when you come back to it.' },
        { icon: '🔥', title: 'Streak bonus XP', text: '+20 for all dailies, more at 3, 7, 30 and 100 days.' },
        { icon: '🐝', title: 'The whole hive feels missed work', text: 'Bees can get sick, hurt or worn out. Fatigue makes them rest.' },
        { icon: '🥚', title: 'Eggs keep their secrets', text: 'No rarity, stats or job until an egg hatches.' },
        { icon: '💬', title: 'New pop-up messages', text: 'Black and gold, from the top, with OK and Go to buttons.' },
        { icon: '🛠', title: 'Movable dev button', text: 'Drag it anywhere.' },
      ],
      fixed: [
        { icon: '🩹', title: 'Header flicker on short pages', text: 'Plus quest stats, form panels and Start My Day loading twice.' },
      ] },
];
// Nov 23 2026 (Craft): the version shown in Settings › About comes from the newest What's New
// entry above, so it can't fall behind again (it still said 1.0.5 on 1.1.0).
const APP_WEB_VERSION = WHATS_NEW[0].version;

const BizzyUpdates = (() => {
    const esc = (t) => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const Cap = window.Capacitor;
    const isApp = !!(Cap && Cap.isNativePlatform && Cap.isNativePlatform());
    const P = (n) => (isApp && Cap.Plugins && Cap.Plugins[n]) || null;
    const REPO = 'CraftWho/BizzyBee-Android';   // Nov 27 2026 (Craft): APK downloads moved to their own public repo; the code repo goes private
    const TOKEN_KEY = 'bizzybee_gh_token', CHECK_KEY = 'bizzybee_update_checked', LATER_KEY = 'bizzybee_update_later';
    const root = () => { const i = location.pathname.indexOf('/src/'); return i >= 0 ? location.pathname.slice(0, i) : ''; };
    const cmp = (a, b) => { const x = String(a).split('.').map(Number), y = String(b).split('.').map(Number); for (let i = 0; i < 3; i++) { if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) - (y[i] || 0); } return 0; };
    const get = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
    const set = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch {} };

    // ---------------- What's New ----------------
    const seenKey = () => (typeof Vault !== 'undefined' && Vault.state && Vault.state.whatsNewSeen) || null;
    function unseen() {
        const seen = seenKey();
        // By each entry's id, newest first (Oct 28 2026): two releases can share
        // a version number. An older save remembers a version instead of an
        // id; then only the newest entry is new.
        if (!seen) return WHATS_NEW;
        const i = WHATS_NEW.findIndex(e => e.id === seen);
        return WHATS_NEW.slice(0, i < 0 ? 1 : i);
    }
    function markSeen() {
        if (typeof Vault === 'undefined' || !Vault.state) return;
        Vault.state.whatsNewSeen = WHATS_NEW[0].id;
        Vault.save();
    }
    function itemHTML(it) {
        return `<div class="wn-it"><span class="wn-ic">${esc(it.icon)}</span><span class="wn-t">${esc(it.title)}<small>${esc(it.text)}</small></span>${it.href ? `<a class="wn-try" href="${root()}/src/${esc(it.href)}">TRY</a>` : ''}</div>`;
    }
    function entryHTML(e) {
        const grp = (cls, label, list) => list && list.length ? `<div class="wn-grp ${cls}"><h3>${label}</h3>${list.map(itemHTML).join('')}</div>` : '';
        return `<div class="wn-page"><div class="wn-top"><div class="wn-seal">🐝</div><h2>WHAT'S NEW</h2><div class="wn-sub">Version ${esc(e.version)} · ${esc(e.date)}</div></div>
            ${grp('new', '✦ NEW', e.new)}${grp('imp', '▲ IMPROVED', e.improved)}${grp('fix', '✚ FIXED', e.fixed)}</div>`;
    }
    function openWhatsNew(entries = unseen(), { onClose } = {}) {
        if (!entries.length || document.querySelector('.wn-scrim')) return;
        let i = 0;
        const s = document.createElement('div');
        s.className = 'wn-scrim';
        s.innerHTML = `<div class="wn" role="dialog" aria-modal="true" aria-label="What's new"><div class="wn-body"></div>
            <div class="wn-foot">${entries.length > 1 ? '<button type="button" class="wn-btn" data-k="prev">‹</button>' : ''}<button type="button" class="wn-btn go" data-k="ok">Got it</button>${entries.length > 1 ? '<button type="button" class="wn-btn" data-k="next">›</button>' : ''}</div>
            ${entries.length > 1 ? `<div class="wn-dots">${entries.map(() => '<i></i>').join('')}</div><p class="wn-more">Missed a few updates? Use ‹ › or swipe to see each one.</p>` : ''}</div>`;
        const body = s.querySelector('.wn-body');
        const draw = () => {
            body.innerHTML = entryHTML(entries[i]);
            s.querySelectorAll('.wn-dots i').forEach((d, n) => d.classList.toggle('on', n === i));
            const pv = s.querySelector('[data-k="prev"]'), nx = s.querySelector('[data-k="next"]');
            if (pv) pv.disabled = i === 0; if (nx) nx.disabled = i === entries.length - 1;
        };
        const close = () => { markSeen(); s.remove(); if (onClose) onClose(); };
        s.addEventListener('click', e => {
            const b = e.target.closest('[data-k]');
            if (e.target === s || (b && b.dataset.k === 'ok')) { close(); return; }
            if (b && b.dataset.k === 'prev' && i > 0) { i--; draw(); }
            if (b && b.dataset.k === 'next' && i < entries.length - 1) { i++; draw(); }
            if (e.target.closest('.wn-try')) markSeen();
        });
        let x0 = null;
        s.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; }, { passive: true });
        s.addEventListener('touchend', e => { if (x0 === null) return; const dx = e.changedTouches[0].clientX - x0; if (Math.abs(dx) > 50) { i = Math.max(0, Math.min(entries.length - 1, i + (dx < 0 ? 1 : -1))); draw(); } x0 = null; });
        draw();
        document.body.appendChild(s);
    }
    async function autoWhatsNew() {
        if (typeof Vault === 'undefined') return;
        await Vault.init();
        if (!Vault.state || (Vault.isOnboarding && Vault.isOnboarding())) return;
        // A brand-new player has nothing "new" to catch up on.
        if (!Vault.state.whatsNewSeen) {
            let xp = 0; try { xp = Vault.getUser().totalXP || 0; } catch {}
            if (xp === 0) { markSeen(); return; }
        }
        if (!unseen().length) return;
        // Wait for Start My Day / level-up screens to finish first.
        const busy = () => document.querySelector('.ds-scrim, .ss-scrim, .lvr, .gfx.on, dialog[open]');
        let tries = 0;
        const t = setInterval(() => { if (!busy() || ++tries > 120) { clearInterval(t); if (!busy()) openWhatsNew(); } }, 1000);
    }

    // ---------------- App updates (Android app) ----------------
    let latest = null;   // { version, size, notes, assetUrl, page }
    const token = () => get(TOKEN_KEY);
    async function installedVersion() {
        try { return (await P('App').getInfo()).version; } catch { return null; }
    }
    // Hidden build number. Always goes up, even if the version label doesn't.
    async function installedBuild() {
        try { return Number((await P('App').getInfo()).build) || 0; } catch { return 0; }
    }
    // Tags look like android-v1.0.9-b12. Older tags (android-v1.0.9) used the last number as the build.
    const buildOf = (tag, version) => { const b = String(tag).match(/-b(\d+)$/); return b ? Number(b[1]) : Number(String(version).split('.').pop()) || 0; };
    async function check({ quiet } = {}) {
        if (!isApp) return { state: 'web' };
        if (window.BB_PERSONAL) return { state: 'none' };   // Nov 2 2026 (Craft): BizzyBee Dev is rebuilt by hand
        const tk = token();
        const headers = { Accept: 'application/vnd.github+json' };
        if (tk) headers.Authorization = `Bearer ${tk}`;
        let r;
        try { r = await fetch(`https://api.github.com/repos/${REPO}/releases/latest`, { headers, cache: 'no-store' }); }
        catch { return { state: 'offline' }; }
        if (r.status === 404 || r.status === 401) return { state: tk ? 'bad-token' : 'no-token' };
        if (!r.ok) return { state: 'error', code: r.status };
        const rel = await r.json();
        const m = String(rel.tag_name || '').match(/(\d+\.\d+\.\d+)/);
        const apk = (rel.assets || []).find(a => /\.apk$/i.test(a.name));
        if (!m || !apk) return { state: 'none' };
        set(CHECK_KEY, String(Date.now()));
        const mine = await installedVersion();
        latest = { version: m[1], build: buildOf(rel.tag_name, m[1]), size: apk.size, notes: rel.body || '', assetUrl: apk.url, page: rel.html_url, date: rel.published_at };
        const myBuild = await installedBuild();
        const available = mine && (myBuild ? latest.build > myBuild : cmp(latest.version, mine) > 0);
        if (available && !quiet) offer();
        return { state: available ? 'available' : 'current', mine, latest };
    }
    function offer() {
        if (!latest || typeof Toast === 'undefined') return;
        if (get(LATER_KEY) === latest.version + '-' + latest.build) return;
        Toast.show(`⬆️ BizzyBee ${latest.version} is ready. Takes about a minute.`, 'neutral', { ms: 15000, action: { label: 'Update now', onClick: openUpdater } });
    }
    function mb(n) { return n ? `${(n / 1048576).toFixed(1)} MB` : ''; }
    async function openUpdater() {
        if (!latest) { const r = await check({ quiet: true }); if (r.state !== 'available' && r.state !== 'current') { if (typeof Toast !== 'undefined') Toast.show(problemText(r.state), 'negative'); return; } }
        if (document.querySelector('.up-scrim')) return;
        const mine = await installedVersion();
        const up = P('BeeUpdater');
        const s = document.createElement('div');
        s.className = 'up-scrim';
        s.innerHTML = `<div class="up-sheet" role="dialog" aria-modal="true" aria-label="App update">
            <h2>⬆️ APP UPDATE</h2>
            <div class="up-ver"><span class="old">${esc(mine || '?')}</span> → <span class="new">${esc(latest.version)}</span><span class="up-meta"> · ${mb(latest.size)}</span></div>
            <p class="up-meta">Your saves stay safe. They live in the cloud, not in the app.</p>
            <div class="up-bar"><i></i></div><p class="up-meta up-pct">${up ? 'Ready to download' : 'This app is too old to update itself. Use the GitHub page this one time.'}</p>
            <ol class="up-steps"><li><b>Download</b> happens right here.</li><li>Android asks <b>"Do you want to install this update?"</b> Tap <b>Update</b>.</li><li>BizzyBee reopens on the new version.</li></ol>
            <div class="up-btns"><button type="button" class="up-btn" data-k="close">Later</button><button type="button" class="up-btn go" data-k="go">${up ? 'Download &amp; install' : 'Open GitHub'}</button></div></div>`;
        document.body.appendChild(s);
        const bar = s.querySelector('.up-bar i'), pct = s.querySelector('.up-pct'), go = s.querySelector('[data-k="go"]');
        let file = null;
        s.addEventListener('click', async e => {
            const b = e.target.closest('[data-k]');
            if (e.target === s || (b && b.dataset.k === 'close')) { set(LATER_KEY, latest.version + '-' + latest.build); s.remove(); return; }
            if (!b || b.dataset.k !== 'go' || go.disabled) return;
            if (!up) { window.open(latest.page, '_blank'); return; }
            if (file) { await install(up); return; }
            go.disabled = true; go.textContent = 'Downloading…';
            const sub = await up.addListener('progress', p => {
                if (p.pct >= 0) { bar.style.width = p.pct + '%'; pct.textContent = `${p.pct}% · ${mb(p.done)} of ${mb(p.total)}`; }
                else pct.textContent = `${mb(p.done)} downloaded`;
            });
            try {
                const headers = { Accept: 'application/octet-stream' };
                if (token()) headers.Authorization = `Bearer ${token()}`;
                file = await up.download({ url: latest.assetUrl, headers });
                bar.style.width = '100%'; pct.textContent = 'Downloaded. Opening the Android installer…';
                go.textContent = 'Install'; go.disabled = false;
                await install(up);
            } catch (err) {
                pct.textContent = `Download failed: ${err && err.message ? err.message : 'try again'}.`;
                go.textContent = 'Try again'; go.disabled = false;
            } finally { try { sub.remove(); } catch {} }
        });
    }
    async function install(up) {
        const ok = await up.canInstall();
        if (!ok.allowed) {
            Toast.show('Android needs your OK once: allow BizzyBee to install updates, then come back and tap Install.', 'neutral', { ms: 20000, action: { label: 'Allow', onClick: () => up.openInstallSettings() } });
            return;
        }
        // Nov 20 2026 (Craft): save point + upload before a new app version installs.
        try { if (typeof Vault !== 'undefined') Vault.createLocalBackup('Before installing a new app version'); } catch { /* still install */ }
        try { if (typeof CloudSyncAuto !== 'undefined' && CloudSyncAuto.pushNow) await CloudSyncAuto.pushNow(); } catch { /* still install */ }
        await up.install();
    }
    function problemText(state) {
        return state === 'no-token' ? "Couldn't find the app's releases on GitHub right now."
            : state === 'bad-token' ? "GitHub didn't accept the token. Check it in Settings › About."
            : state === 'offline' ? "Couldn't reach GitHub. Check your connection."
            : "Couldn't check for updates right now.";
    }
    async function autoCheck() {
        if (!isApp) return;   // Nov 23 2026 (Craft): no token needed any more (public repo)
        const last = Number(get(CHECK_KEY) || 0);
        if (Date.now() - last < 6 * 3600000) return;
        setTimeout(() => check().catch(() => {}), 6000);
    }

    // ---------------- Settings › About ----------------
    // Nov 2 2026 (Craft): the website version updates itself. Each deploy
    // writes /version.json (tools/stamp-version.mjs): date · batch · commit.
    // The commit points to the exact code on GitHub when something breaks.
    async function siteStamp() {
        const h = location.hostname;
        if (h === '127.0.0.1' || h === '[::1]' || h.endsWith('.local') || (h === 'localhost' && !isApp)) return 'PC local';
        try {
            const v = await (await fetch(new URL('/version.json', location.origin), { cache: 'no-store' })).json();
            const day = v.builtAt ? new Date(v.builtAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) : '';
            return [day, v.batch, v.commit ? String(v.commit).slice(0, 7) : ''].filter(Boolean).join(' · ') || 'unknown';
        } catch { return 'unknown'; }
    }
    // <UpdateSummary>
    // Nov 25 2026 (Craft): ONE "Check for updates". It used to look for a new APK only; new app files were on
    // a separate Updates page, so "You're on the newest version" was shown while an update was waiting.
    // This turns what both checks found into one line and says what the Update button will do.
    //   apk:   { state: 'available' | 'current' | 'offline' | ..., latest }   (the APK on GitHub)
    //   files: null (not the app's own copy) | { ready: info } | { current: true } | { offline: true } | { failed: 'why' }
    function updateSummary({ apk, files } = {}) {
        const parts = [];
        let kind = null;
        if (files && files.ready) { parts.push(`App files: update ready${files.ready.label ? ` (${files.ready.label})` : ''}.`); kind = 'files'; }
        else if (files && files.failed) parts.push(`App files: could not check (${files.failed}).`);
        else if (files && files.offline) parts.push('App files: offline, try again when connected.');
        if (apk && apk.state === 'available') { parts.push(`App ${apk.latest.version} is ready to install.`); if (!kind) kind = 'apk'; }
        else if (apk && apk.state !== 'current' && apk.state !== 'none' && apk.state !== 'web') parts.push('App: ' + problemText(apk.state));
        if (!parts.length) parts.push("You're on the newest version. Checked just now.");
        return { text: parts.join(' '), kind };
    }
    // </UpdateSummary>
    const WU = () => (typeof WebUpdate !== 'undefined' ? WebUpdate : null);
    // web-update.js is added by app.js a moment after the page starts: wait for it (up to 3 seconds).
    async function waitWU() {
        for (let i = 0; i < 30 && !WU(); i++) await new Promise(r => setTimeout(r, 100));
        const W = WU();
        return W && W.isApp && W.isApp() ? W : null;
    }
    async function checkFiles() {
        const W = await waitWU();
        if (!W) return null;
        let r = null;
        try { r = await W.check({ force: true }); } catch { /* reported below */ }
        const rd = W.ready();
        if (rd) return { ready: rd };
        if (r && r.offline) return { offline: true };
        if (r && r.current) return { current: true };
        const l = W.last && W.last();
        return { failed: (l && l.state === 'failed' && l.note) || 'no answer from the site' };
    }
    // Both checks at once: the APK (GitHub) and the app's files (the site).
    async function checkAll() {
        const [apk, files] = await Promise.all([check({ quiet: true }).catch(() => ({ state: 'error' })), checkFiles().catch(() => ({ failed: 'check failed' }))]);
        return { apk, files };
    }
    async function renderAbout(host) {
        if (!host) return;
        const mine = isApp ? await installedVersion() : null;
        host.innerHTML = `
            <div class="row"><span class="hx">🐝</span><span class="mid"><b id="ab-title">BizzyBee ${esc(APP_WEB_VERSION)}</b><small id="ab-sub">Website …${mine ? ` · App ${esc(mine)}` : ''}</small></span><button type="button" class="btn" id="ab-update" hidden>Update</button></div>
            ${isApp ? `<div class="row"><span class="hx">🔁</span><span class="mid"><b>Check for updates</b><small id="ab-check-note">${get(CHECK_KEY) ? `Checked ${new Date(Number(get(CHECK_KEY))).toLocaleString()}` : 'Not checked yet'}</small></span><button type="button" class="btn" id="ab-check">Check</button></div>
            <div class="row" id="ab-auto-row" hidden><span class="hx">🔄</span><span class="mid"><b>Update by itself</b><small id="ab-auto-note"></small></span><label class="toggle-switch"><input type="checkbox" id="ab-auto" aria-label="Update by itself"><span class="toggle-switch-track"><span class="toggle-switch-thumb"></span></span></label></div>
            <a class="row" id="ab-history" href="../app-updates/app-updates.html" hidden><span class="hx">🗂️</span><span class="mid"><b>Update history</b><small>Every update this phone loaded</small></span><span class="chev">›</span></a>` : ''}
            <button type="button" class="row" id="ab-news"><span class="hx">📰</span><span class="mid"><b>What's new</b><small>Every update and what changed</small></span><span class="chev">›</span></button>`;
        const $ = (id) => host.querySelector('#' + id);
        siteStamp().then(t => { $('ab-sub').textContent = `Website ${t}${mine ? ` · App ${mine}` : ''}`; });   // Nov 2 2026 (Craft)
        $('ab-news').addEventListener('click', () => openWhatsNew(WHATS_NEW));
        if (!isApp) return;
        let found = { text: '', kind: null };
        const show = (r) => {
            found = updateSummary(r);
            $('ab-check-note').textContent = found.text;
            $('ab-update').hidden = !found.kind;
            $('ab-update').disabled = false; $('ab-update').textContent = 'Update';
            $('ab-title').innerHTML = `BizzyBee ${esc(APP_WEB_VERSION)}${found.kind ? '<span class="ab-dot"></span>' : ''}`;
        };
        // New app files load first (safety copy, cloud save, restart). A new APK opens its installer.
        const update = async () => {
            if (found.kind === 'apk') { openUpdater(); return; }
            const W = WU(); if (found.kind !== 'files' || !W) return;
            $('ab-update').disabled = true; $('ab-update').textContent = 'Updating…';
            $('ab-check-note').textContent = 'Loading the new files. BizzyBee restarts in a moment.';
            const res = await W.apply();
            if (!res.ok) { $('ab-update').disabled = false; $('ab-update').textContent = 'Update'; $('ab-check-note').textContent = 'Update failed: ' + res.error; }
        };
        const run = async () => {
            $('ab-check-note').textContent = 'Checking…'; set(LATER_KEY, null);
            show(await checkAll());
            // The switch is on: a ready file update loads by itself, right after the check found it.
            const W = WU();
            if (found.kind === 'files' && W && W.autoOn && W.autoOn()) update();
        };
        $('ab-check').addEventListener('click', run);
        $('ab-update').addEventListener('click', update);
        // The auto-update switch and the history link belong to the app's own copy of the files.
        waitWU().then(W => {
            if (!W || !W.autoOn || !$('ab-auto-row')) return;
            const sw = $('ab-auto'), say = () => { $('ab-auto-note').textContent = sw.checked ? 'New app files download and restart BizzyBee by themselves. A safety copy is made first.' : 'Off: new app files wait until you tap Update here.'; };
            $('ab-auto-row').hidden = false; $('ab-history').hidden = false;
            sw.checked = W.autoOn(); say();
            sw.addEventListener('change', () => { W.setAuto(sw.checked); say(); if (typeof Toast !== 'undefined') Toast.show(sw.checked ? '🔄 Updates load by themselves.' : 'Updates wait for you.', 'positive'); });
        });
        run();   // Nov 23 2026 (Craft): works without a token now. Nov 25: checks the APK and the files together.
    }

    function start() {
        const path = location.pathname;
        if (!/\/(features|plugins)\//.test(path) || /\/onboarding\//.test(path)) return;
        autoWhatsNew();
        autoCheck();
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
    return { version: APP_WEB_VERSION, entries: WHATS_NEW, openWhatsNew, check, checkAll, updateSummary, openUpdater, renderAbout, isApp };
})();
