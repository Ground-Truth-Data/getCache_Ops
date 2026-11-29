<script lang="ts">
	import { brand } from '../brand';
	import { fresh, ownSignIn, signOut, space } from '../data/auth';
	import { follow, signedIn } from '../data/cloud';
	import { logoUrl, space as spaceOf, type Space as SpaceRow } from '../company/central';
	import Companies from '../company/Companies.svelte';
	import Space from '../company/Space.svelte';
	import Plugins from '../forms/Plugins.svelte';
	import { openDatabase, query, type Ops } from '../data/db';
	import Box from '../plugin/Box.svelte';
	import { reports } from '../plugin/host';
	import { VERSION } from '../version';
	import Advanced from './Advanced.svelte';
	import Custom from './Custom.svelte';
	import Reports from './Reports.svelte';
	import { route } from './route.svelte';

	let ops = $state<Ops>();
	let error = $state<string>();
	let pullFailed = $state<string>();
	let source = $state('');

	const pages = [...(space ? [['company', 'Organization']] : []), ['home', 'Home'], ['reports', 'Reports'], ['plugins', 'Plugins'], ...reports.map((r) => [`p/${r.id}`, r.name]), ['custom', 'Custom'], ['advanced', 'Advanced']];
	const parts = $derived(route.path.split('?')[0].split('/'));
	// Organizations has no tab or tile: Chris parked companies (5 Nov); invite links still land here.
	const orgsPage = $derived(parts[0] === 'organizations');
	const page = $derived(pages.find(([path]) => path === parts.slice(0, parts[0] === 'p' ? 2 : 1).join('/')) ?? pages[0]);
	const report = $derived(reports.find((r) => page[0] === `p/${r.id}`));

	async function open(bytes: ArrayBuffer | Uint8Array, name: string) {
		try {
			await openDatabase(bytes);
			ops = { query };
			source = name;
			error = undefined;
		} catch (e) {
			error = `${name} ${(e as Error).message}`;
		}
	}


	const LIVE = 'your Get Cache account';
	let account = $state<ReturnType<typeof signedIn>>(null);
	let updated = $state<number>();
	let now = $state(Date.now());
	setInterval(() => (now = Date.now()), 30_000);
	const ago = $derived.by(() => {
		if (!updated) return '';
		const m = Math.round((now - updated) / 60_000);
		return m < 1 ? 'just now' : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} d ago`;
	});
	// Again on coming back from the app's tab, where the planter may have signed in.
	// A company's own page needs only the sign-in; the planter's whole Central copy is built once a page shows it.
	let following = false;
	async function watch() {
		await fresh().catch((e) => console.warn('[ops] sign-in not refreshed', e));
		account ||= signedIn();
		if (!account || following || page[0] === 'company') return;
		following = true;
		follow(
			(bytes, at) => {
				if (source && source !== LIVE) return;
				open(bytes, LIVE);
				updated = at ? Date.parse(at) : undefined;
			},
			() => ((account = null), (following = false), (pullFailed = undefined)),
			(failed) => (pullFailed = failed),
		);
	}
	// Only Get Cache's own site can read the planter's file and sign-in: a popup there sends a copy here.
	const HOME = location.hostname.endsWith('localhost') ? location.origin : 'https://getcache.org';
	const PHONE = 'your Get Cache data';
	const askHome = () => window.open(`${HOME}/share?to=${encodeURIComponent(location.origin)}`, 'getcache', 'popup,width=420,height=640');
	function received(e: MessageEvent) {
		if (e.origin === HOME && e.data?.getcache) open(e.data.getcache, PHONE);
	}

	// On Get Cache's own site, the app's file is this browser's newest data, unsent rows included (OPS_READ.md).
	const LOCAL = "this browser's Get Cache data";
	const WORK = ['mapFeatureEntity', 'qaPlotEntity', 'bagUpEntity', 'tallyEntity', 'blockEntity'];
	async function local() {
		if (location.origin !== HOME || (source && source !== LOCAL)) return;
		const file = await navigator.storage.getDirectory().then((d) => d.getFileHandle('getcache-v57.sqlite3')).then((h) => h.getFile(), () => null);
		if (!file) return;
		await open(await file.arrayBuffer(), LOCAL);
		// A file the app was born with holds no work: leave the page to the cloud copy.
		if (ops && !ops.query(`SELECT ${WORK.map((t) => `(SELECT count(*) FROM ${t})`).join(' + ')} AS n`)[0]?.n) ((ops = undefined), (source = ''));
	}
	// A company's own address: its name heads the page, or "not found".
	let company = $state<SpaceRow | null>();
	const loadSpace = async () => {
		if (space) company = (await spaceOf(space).catch((e) => (console.warn('[ops] company', e), undefined))) ?? null;
	};
	const signedInNow = () => watch().then(loadSpace);
	let tried = $state(false);
	local().finally(() => ((tried = true), signedInNow()));
	const why = $derived(
		ops || !tried || account ? '' : location.origin === HOME ? "No Get Cache data in this browser yet, and no Get Cache sign-in here." : 'No data yet: use Sync Get Cache, or drop a backup file.',
	);
	const focused = () => (watch(), source === LOCAL && local());
	let pick = $state<HTMLInputElement>();
	let headHeight = $state(0);

	async function openFile(file?: File) {
		if (file) open(await file.arrayBuffer(), file.name);
	}

	function drop(e: DragEvent) {
		e.preventDefault();
		if (!account) openFile(e.dataTransfer?.files[0]);
	}

</script>

<svelte:head><title>{brand.name}</title><link rel="icon" type="image/png" href={brand.icon} /></svelte:head>

<svelte:window ondragover={(e) => e.preventDefault()} ondrop={drop} onfocus={focused} onmessage={received} />

<!-- --site-head: where a table's frozen header row docks, flush under this header whatever its wrapped height. The
     header's 2px floor, in the band's colour, covers the seam the band's fractional edge opens under it. -->
<div class="font-sans" style:--accent={brand.accent} style:--rt-yellow={brand.accent} style:--site-head="{headHeight}px">
	<header class="sticky top-0 z-10 print:hidden border-b border-rule bg-surface shadow-[0_2px_var(--at-inset)]" bind:offsetHeight={headHeight}>
		<nav class="mx-auto flex max-w-7xl flex-wrap items-center gap-x-1 gap-y-2 px-6 py-3">
			{#if space}
				<a href="." class="mr-2 flex sm:mr-4 items-center gap-2 font-display text-2xl text-(--accent)">
					{#if company?.logo}<img src={logoUrl(company)} alt="" class="h-7 sm:h-10" />{/if}<span data-company-head>Get Cache{company ? ` · ${company.name}` : ''}</span>
				</a>
			{:else}
				<!-- Each half already holds half the art board's gap, so only the outer sides get padding: the two still sit flush. -->
				<div class="mr-2 flex sm:mr-4">
					{#each brand.logos as src, i (src)}
						<a href={i ? '.' : `${HOME}/app/menu`} class="rounded-xl py-1 transition-colors hover:bg-white/10 {i ? 'pr-2' : 'pl-2'}" title={i ? 'Ops home' : 'Back to Get Cache'}>
							<!-- The letters are 57% of the art, set low under the dragonflies: this height and lift line them up with a nav pill. -->
							<img {src} alt={i ? 'Ops' : 'Get Cache'} class="relative -top-[7px] h-[68px]" />
						</a>
					{/each}
				</div>
			{/if}
			<!-- An organization's own address is only that organization: no reports, no sample, no sync. -->
			{#if !space}
			{#each pages as [path, label] (path)}
				<a class="nav-pill" class:active={orgsPage ? path === 'advanced' : page[0] === path} aria-current={page[0] === path ? 'page' : undefined} href={path}>{label}</a>
			{/each}
			{#if account}
				<span class="ml-auto font-display text-lg text-muted" title="When your phone last sent data to Get Cache" data-updated>{ago && `Updated ${ago}`}</span>
			{:else if location.origin !== HOME}
				<button class="rt-fancy-btn ml-auto rounded-lg px-3 py-1 font-display text-lg" onclick={askHome} data-ask><img src="sync.webp" alt="" class="-my-2 mr-0.5 inline h-8 align-middle brightness-0" />Sync<span class="max-sm:hidden"> Get Cache</span></button>
			{/if}
			{#if !account}
				<button class="rounded-lg p-2 text-muted hover:bg-(--accent)/15 hover:text-(--accent)" title="Import a backup" aria-label="Import a backup" onclick={() => pick?.click()} data-import>
					<svg viewBox="0 0 24 24" class="h-6 w-6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 15V3M7 8l5-5 5 5M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4" /></svg>
				</button>
			{/if}
			<input bind:this={pick} type="file" class="hidden" onchange={(e) => openFile(e.currentTarget.files?.[0])} />
			{/if}
			{#if ownSignIn && account}
				<button class="small-btn {space ? 'ml-auto' : ''}" onclick={() => (signOut(), location.reload())} data-sign-out>Sign out</button>
			{/if}
		</nav>
	</header>

	<main class="mx-auto max-w-7xl px-6 py-6">
		{#if error}<p class="mb-4 text-muted" data-error>{error}</p>{/if}
		<!-- A failed cloud pull says nothing over a copy from the phone or a file. -->
		{#if pullFailed && (!source || source === LIVE)}<p class="mb-4 text-muted" data-error>{LIVE}: {pullFailed}</p>{/if}
		{#if why && page[0] !== 'company' && page[0] !== 'plugins' && !orgsPage}<p class="mb-4 text-muted" data-why>{why}</p>{/if}
		<!-- Svelte keeps the old page when the new one throws while built, under the new tab: a page's failure stays its own. -->
		{#key orgsPage || page[0]}
		<svelte:boundary onerror={(e) => console.error('[ops] page', page[0], e)}>
		{#if orgsPage}
			<Companies me={account} {ops} {signedInNow} />
		{:else if page[0] === 'company'}
			<Space slug={space!} {company} me={account} token={parts[0] === 'join' ? parts[1] : undefined} reload={loadSpace} {signedInNow} />
		{:else if page[0] === 'plugins'}
			<Plugins me={account} sub={parts[1]} id={parts[2]} answer={parts[3]} {signedInNow} />
		{:else if page[0] === 'home' || page[0] === 'reports'}
			<Reports {ops} page={page[0]} slug={parts[1]} />
		{:else}
			{#if page[0] !== 'advanced'}<h1 class="mb-6 font-display text-3xl text-(--accent)">{page[1]}</h1>{/if}
			{#if page[0] === 'custom'}
				<p class="mb-4 text-sm text-muted" data-warning>Raw tables change between versions. Reports are the stable way to build.</p>
				{#if ops}<Custom {ops} />{:else}<p class="text-muted" data-nodata>No data yet</p>{/if}
			{:else if page[0] === 'advanced'}
				{#if ops}<Advanced {ops} />{:else}<h1 class="mb-6 font-display text-3xl text-(--accent)">SQL Queries</h1><p class="text-muted" data-nodata>No data yet</p>{/if}
			{:else if ops && report}
				<!-- Each copy is a new ops: a live copy keeps one `source`, so keying on it froze the first. -->
				{#key [report, ops]}<Box {report} {ops} />{/key}
			{:else}
				<p class="text-muted" data-nodata>No data yet</p>
			{/if}
		{/if}
		{#snippet failed(e)}<p class="text-muted" data-failed>This page failed: {(e as Error).message}</p>{/snippet}
		</svelte:boundary>
		{/key}
	</main>

	<span class="fixed right-3 bottom-3 rounded-md border border-rule bg-surface px-2 py-0.5 font-display text-sm text-muted" title="Version" data-version>{VERSION}</span>
</div>
