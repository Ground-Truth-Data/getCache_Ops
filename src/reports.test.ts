import { readFileSync } from 'node:fs';
import { beforeAll, expect, test } from 'vitest';
import { openDatabase, query } from './data/db';
import { reports, seasonReports } from './reports';
import { PERSON_NAME } from './app/people';

beforeAll(async () => {
	await openDatabase(readFileSync(new URL('../public/sample.sqlite', import.meta.url)));
});

const rows = (slug: string, from = '') => {
	const season = seasonReports.find((r) => r.slug === slug);
	return season ? query(season.sql, [from]) : query(reports.find((r) => r.slug === slug)!.sql);
};
const total = (slug: string, col: string, from?: string) => rows(slug, from).reduce((n, r) => n + ((r[col] as number) ?? 0), 0);

test('Home’s tables and the Reports page’s season views, one per pill', () => {
	expect(reports.map((r) => r.slug)).toEqual(['planting', 'trees', 'caches', 'blocks', 'quality', 'surveys', 'bag-ups', 'people', 'maps', 'companies', 'edits', 'backdated']);
	expect(seasonReports.map((r) => r.slug)).toEqual(['block-totals', 'days', 'seedlots']);
});

test.each([
	['planting', ['date', 'block', 'piece', 'cache', 'bag', 'time', 'planter', 'lot', 'trees', 'value', 'per tree', 'currency']],
	['trees', ['lot', 'trees/box', 'trees/bundle', 'per tree', 'trees', 'value', 'currency', 'days', 'blocks']],
	['caches', ['cache', 'block', 'lot', 'boxes', 'trees/box', 'total', 'counted', 'counted by', 'delivery', 'delivered', 'delivered by']],
	['days', ['date', 'trees', 'bag-ups']],
	['block-totals', ['block', 'allocated', 'trees', 'days']],
	['seedlots', ['seedlot', 'species', 'delivered', 'planted', 'in caches', 'days']],
	['blocks', ['block', 'allocated', 'delivered', 'planted', 'in caches', 'left to plant']],
	['surveys', ['survey', 'block', 'date', 'stems/ha', 'total ha', 'plots', 'occupied', 'trees planted', 'faults', 'missed', 'excess', 'Density', 'Quality', 'Payment']],
	['quality', ['plot no.', 'plot ID', 'survey', 'block', 'trees planted', 'plantable spots', 'excess', 'credit', 'unsatisfactory', 'comments', 'faults', 'time', 'Open LoCode', 'surveyor', 'occupied']],
	['bag-ups', ['date', 'time', 'planter', 'work', 'block', 'place', 'tallies', 'trees']],
	['people', ['name', 'added', 'bag-ups', 'trees', 'last planted', 'hidden']],
	['maps', ['map', 'pieces', 'pins', 'blocks', 'companies', 'created', 'by']],
])('%s has rows on the sample and the app’s columns, in its order, with no ids, keys or JSON', (slug, cols) => {
	const r = rows(slug);
	expect(r.length).toBeGreaterThan(0);
	expect(Object.keys(r[0])).toEqual(cols);
});

test('the reports agree on the season’s trees', () => {
	const planted = total('planting', 'trees');
	expect(total('trees', 'trees')).toBe(planted);
	for (const slug of ['days', 'block-totals']) expect(total(slug, 'trees')).toBe(planted);
	expect(total('seedlots', 'planted')).toBe(planted);
	expect(total('seedlots', 'in caches')).toBe(total('caches', 'total'));
	expect(total('blocks', 'planted')).toBe(planted);
	expect(total('bag-ups', 'trees')).toBe(planted);
	expect(total('people', 'trees')).toBe(planted);
	expect(total('people', 'bag-ups')).toBe(rows('bag-ups').length);
	expect(total('blocks', 'in caches')).toBe(total('caches', 'total'));
	expect(total('blocks', 'delivered')).toBe(planted + total('blocks', 'in caches'));
});

test('a season view counts only trees planted on or after its start', () => {
	const late = query(`SELECT CAST(sum(t.plantedQty) AS INTEGER) AS n FROM bagUpView b JOIN tallyView t USING (bagUpKey) WHERE b.plantedDt >= '2026-06-01'`)[0].n;
	for (const slug of ['days', 'block-totals']) expect(total(slug, 'trees', '2026-06-01')).toBe(late);
	expect(total('seedlots', 'planted', '2026-06-01')).toBe(late);
	expect(total('days', 'trees', '2027-01-01')).toBe(0);
});

test('companies and edits read the sample, which has none', () => {
	expect(rows('companies')).toEqual([]);
	expect(rows('edits')).toEqual([]);
});

test('the plots add up to their surveys', () => {
	expect(total('quality', 'trees planted')).toBe(total('surveys', 'trees planted'));
	expect(total('quality', 'unsatisfactory')).toBe(total('surveys', 'faults'));
	expect(rows('quality').filter((r) => r.occupied === 'yes').length).toBe(total('surveys', 'occupied'));
});

test('a bag-up filed at a cache pin shows under cache, never under piece', () => {
	const caches = new Set(query(`SELECT featureName FROM mapFeatureView WHERE pinIcon = 'cache'`).map((r) => r.featureName));
	const planting = rows('planting');
	expect(planting.some((r) => caches.has(r.cache))).toBe(true);
	expect(planting.filter((r) => caches.has(r.piece))).toEqual([]);
});

test('quality pays on the 704 curve', () => {
	const paid = rows('surveys').filter((r) => r.Quality != null);
	expect(paid.length).toBeGreaterThan(0);
	for (const { Quality, Payment } of paid) {
		const a = (Quality as number) * 1.08;
		expect(Payment).toBeCloseTo(Math.max(0, Math.min(100, a - (100 - a) ** 2 / 8)), 0);
	}
});

test('every column of people’s names is headed so the table draws each name as their pill', () => {
	const names = new Set(query("SELECT coalesce(nullif(alias, ''), username) AS n FROM personView").map((r) => r.n));
	// Back-dated reads a column only the cloud copy has; backdated.test.ts checks its people.
	const phone = reports.filter((r) => r.slug !== 'backdated');
	const unmarked = [...phone.map((r) => [r.slug, query(r.sql)] as const), ...seasonReports.map((r) => [r.slug, query(r.sql, [''])] as const)].flatMap(([slug, rs]) =>
		Object.keys(rs[0] ?? {})
			.filter((c) => rs.some((r) => r[c] != null) && rs.every((r) => r[c] == null || names.has(r[c])) && !PERSON_NAME.test(c))
			.map((c) => `${slug}: ${c}`),
	);
	expect(unmarked).toEqual([]);
	expect(['quality', 'bag-ups', 'people', 'maps'].every((s) => Object.keys(rows(s)[0]).some((c) => PERSON_NAME.test(c)))).toBe(true);
});
