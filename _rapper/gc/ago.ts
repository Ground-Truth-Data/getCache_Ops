import { m } from "$parent/src/lib/paraglide/messages";

const STEPS: [ms: number, unit: () => string][] = [
	[365 * 864e5, m.gc_when_unit_year],
	[7 * 864e5, m.gc_when_unit_week],
	[864e5, m.gc_when_unit_day],
	[36e5, m.gc_when_unit_hour],
	[6e4, m.gc_when_unit_minute],
];

/** How long ago, in the fewest characters a row can hold: now · 5m · 3h · 2d · 4w · 1y. */
export function ago(iso: string, now = Date.now()) {
	const age = Math.max(0, now - Date.parse(iso));
	const step = STEPS.find(([ms]) => age >= ms);
	return step ? `${Math.floor(age / step[0])}${step[1]()}` : m.gc_when_now();
}
