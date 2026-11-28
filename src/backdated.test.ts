import { beforeAll, expect, test } from 'vitest';
import { PERSON_NAME } from './app/people';
import { build } from './data/cloud';
import { openDatabase, query } from './data/db';
import { BACKDATED_DAYS, reports } from './reports';

const stamp = { kind: 'edit', replacesKey: '', editedByKey: 'p' };
const blocks = ['honest', 'back', 'thirteen', 'edited', 'nulled', 'stale'];
// Each block carries one case; 'stale' is a block version written long before it reached the cloud.
const central: Record<string, Record<string, unknown>[]> = {
	personEntity: [{ personKey: 'p', createdAt: '2026-05-01' }],
	personTable: [{ versionKey: 'p1', personKey: 'p', username: 'Sam Planter', alias: '', color: '', colorPickedAt: '', createdAt: '2026-05-01', replacesKey: '', kind: 'edit', actKey: 'p1', centralReceivedAt: '2026-05-01' }],
	blockEntity: blocks.map((k) => ({ blockKey: k, createdAt: '2026-09-01', createdByKey: 'p' })),
	blockTable: blocks.map((k) => ({
		...stamp,
		versionKey: `k-${k}`,
		actKey: `k-${k}`,
		blockKey: k,
		blockName: k,
		...(k === 'stale' ? { createdAt: '2026-10-01T12:00:00.000Z', centralReceivedAt: '2026-11-20T12:00:00.000000+00:00' } : { createdAt: '2026-09-01', centralReceivedAt: '2026-09-01' }),
	})),
	bagUpEntity: ['honest', 'back', 'thirteen', 'edited', 'nulled'].map((k) => ({ bagUpKey: k, bagNo: 1, workMode: 'planting', createdAt: '2026-08-01', createdByKey: 'p' })),
	bagUpTable: [
		['honest', '2026-11-20', '2026-11-20T20:00:00.000Z', '2026-11-21T03:00:00.000000+00:00'],
		['back', '2026-10-01', '2026-11-25T18:00:00.000Z', '2026-11-25T18:01:00.000000+00:00'],
		['thirteen', '2026-11-10', '2026-11-22T18:00:00.000Z', '2026-11-23T00:00:00.000000+00:00'],
		['edited', '2026-09-01', '2026-09-01T20:00:00.000Z', '2026-09-02T03:00:00.000000+00:00'],
		['edited', '2026-09-01', '2026-11-20T20:00:00.000Z', '2026-11-20T20:01:00.000000+00:00'],
		['nulled', '2026-08-01', '2026-08-01T20:00:00.000Z', null],
		['nulled', '2026-08-01', '2026-11-20T20:00:00.000Z', '2026-11-20T20:01:00.000000+00:00'],
	].map(([k, plantedDt, createdAt, centralReceivedAt], i) => ({
		...stamp,
		versionKey: `b${i}`,
		actKey: `b${i}`,
		replacesKey: i === 4 ? 'b3' : i === 6 ? 'b5' : '',
		bagUpKey: k,
		blockKey: k,
		workMode: 'planting',
		plantedDt,
		createdAt,
		centralReceivedAt,
	})),
};

let flagged: Record<string, unknown>[];
beforeAll(async () => {
	await openDatabase(await build(async (path) => Response.json(central[path.split('?')[0]] ?? [])));
	flagged = query(reports.find((r) => r.slug === 'backdated')!.sql);
});
const named = (name: string) => flagged.filter((r) => r.name === name);

test('a bag-up planted well before the cloud heard of it is flagged, with who and by how much', () => {
	expect(named('back')).toEqual([expect.objectContaining({ by: 'Sam Planter', claimed: '2026-10-01', 'days early': 55 })]);
	expect(Object.keys(flagged[0]).some((c) => PERSON_NAME.test(c))).toBe(true);
});

test('a version written well before it reached the cloud is flagged', () => {
	expect(named('stale')).toEqual([expect.objectContaining({ 'days early': 50 })]);
});

test('an honest bag-up is not flagged', () => {
	expect(named('honest')).toEqual([]);
});

test(`${BACKDATED_DAYS - 1} days offline is not flagged`, () => {
	expect(named('thirteen')).toEqual([]);
});

test('a later edit to an honest old bag-up does not flag it', () => {
	expect(named('edited')).toEqual([]);
});

test('a row the cloud took before it stamped arrivals is never flagged', () => {
	expect(named('nulled')).toEqual([]);
});

test('most days early first', () => {
	expect(flagged.map((r) => r.name)).toEqual(['back', 'stale']);
});
