// _rapper/ is GENERATED from rapper's last commit: the admin table kit and the
// Get Cache tokens it paints with, so every Ops table is admin's code. Beside a
// fetch workspace it is rewritten on every dev, build and test; alone (Vercel, a
// fork) the committed copy is used. Edit in ~/DEV/fetch/rapper, never here.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

const rapper = '../fetch/rapper';
const files = [
	...['AdminDataTable', 'AdminPager', 'ColumnPicker', 'JsonPeek', 'Pill', 'SegmentedControl', 'TableToolbar'].map((f) => `rt/admin/${f}.svelte`),
	...['columnPrefs', 'exportRows', 'frozenLeft', 'sortRows'].map((f) => `rt/admin/${f}.ts`),
	'rt/admin/adminTable.css',
	'rt/admin/adminTokens.css',
	'gc/mobile.css',
	'gc/rowShell.css',
	'gc/fancyButton.css',
	'gc/form.ts',
	'gc/formSurvey.ts',
	'gc/plainly.ts',
	'gc/FormView.svelte',
	// The inbox's furniture: Plugins draws through it.
	...['InboxChrome', 'GoChevron', 'NestPill', 'NestGroup', 'RowGrip', 'SearchInput', 'FancyButton', 'Icon', 'IdentityPill', 'HeaderLink', 'OrgCard'].map((f) => `gc/${f}.svelte`),
	'gc/rowDrag.ts',
	// The one plugins list, the phone's too.
	...['PluginCard.svelte', 'PluginList.svelte', 'ago.ts'].map((f) => `gc/${f}`),
	'gc/iconPaths.ts',
	// Every string the kit above asks $parent for: src/lib/paraglide/messages.ts serves them.
	'gc/messages/en.json',
	...['pen_edit_icon_white', 'note_icon_white'].map((f) => `gc/assets/${f}.webp`),
	'rig/assets/arrowIconGold.webp',
];

// Written in place and only when changed: a deleted and recreated folder drops out of Vite's watcher, which then serves the old kit.
if (existsSync(`${rapper}/.git`)) {
	for (const f of files) {
		const bytes = execFileSync('git', ['-C', rapper, 'show', `HEAD:${f}`], { maxBuffer: 1 << 26 });
		const to = `_rapper/${f}`;
		if (existsSync(to) && readFileSync(to).equals(bytes)) continue;
		mkdirSync(dirname(to), { recursive: true });
		writeFileSync(to, bytes);
	}
}

// schema/ likewise from getCache's last commit: its tables, derive.ts (the phone's live rule that fills their *View
// tables) and the plugins file's DDL.
const getCache = '../fetch/getCache';
if (existsSync(`${getCache}/.git`)) {
	for (const [from, to] of [
		['src/routes/(getcache)/db/sql/generatedV2/_opsDdl.sql', 'schema/v57.sql'],
		['supabase/functions/_shared/derive.ts', 'schema/derive.ts'],
		['db/pluginsFile.ts', 'schema/pluginsFile.ts'],
	]) {
		const bytes = execFileSync('git', ['-C', getCache, 'show', `HEAD:${from}`], { maxBuffer: 1 << 26 });
		if (!existsSync(to) || !readFileSync(to).equals(bytes)) writeFileSync(to, bytes);
	}
}
