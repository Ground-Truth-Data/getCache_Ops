<!-- The inbox's top: pill rows, search and buttons. Get Cache's inbox and Ops' plugins both draw through it. -->
<script lang="ts" module>
export type ChromePill = { key: string; label: string; icon?: string | null; sep?: "chev" | "div" | null; on?: boolean; chain?: boolean };
export type ChromeButton = { label: string; aria?: string; icon: Snippet; gold?: boolean; /** Gold border on black: the lead button without the fancy fill. */ ring?: boolean; onclick?: () => void; href?: string; /** As wide as its label, not an even share of the row. */ hug?: boolean };
</script>

<script lang="ts">
import type { Snippet } from "svelte";
import { flip } from "svelte/animate";
import FancyButton from "./FancyButton.svelte";
import GoChevron from "./GoChevron.svelte";
import SearchInput from "./SearchInput.svelte";

type Props = {
    /** One scrolling row each; search shows only when there is a row. */
    rows?: ChromePill[][];
    onpill?: (key: string, row: number) => void;
    query?: string;
    placeholder?: string;
    clearLabel?: string;
    /** After a divider at the end of the first row: the inbox's trash. */
    pillsEnd?: Snippet;
    /** Beside the search field: the inbox's filter button. */
    searchEnd?: Snippet;
    below?: Snippet;
    buttons?: ChromeButton[];
    /** Search above the pill rows, not under them. */
    searchFirst?: boolean;
};

let { rows = [], onpill, query = $bindable(""), placeholder, clearLabel, pillsEnd, searchEnd, below, buttons = [], searchFirst = false }: Props = $props();

let scrollers = $state<HTMLElement[]>([]);
// The lit pill slides to the front, so its row scrolls back to show it.
$effect(() => {
    rows.forEach((r, i) => {
        void r.find((p) => p.on)?.key;
        scrollers[i]?.scrollTo({ left: 0, behavior: "smooth" });
    });
});
</script>

{#snippet search()}
    {#if rows.length}
        <div class="inbox-search">
            <div class="inbox-search-field">
                <SearchInput bind:value={query} {placeholder} {clearLabel} />
            </div>
            {@render searchEnd?.()}
        </div>
        {@render below?.()}
    {/if}
{/snippet}

{#if rows.length || buttons.length}
    <div class="inbox-chrome">
        {#if searchFirst}{@render search()}{/if}
        {#each rows as row, ri (ri)}
            <div class="inbox-pills" bind:this={scrollers[ri]}>
                {#each row as p (p.key)}
                    <span class="inbox-pill-slot" animate:flip={{ duration: 460 }}>
                        {#if p.sep === "div"}
                            <span class="inbox-pill-div"></span>
                        {:else if p.sep}
                            <span class="inbox-pill-sep"><GoChevron /></span>
                        {/if}
                        <button
                            type="button"
                            class="inbox-pill"
                            class:inbox-pill--on={p.on}
                            class:inbox-pill--chain={p.chain}
                            class:inbox-pill--bare={!p.icon}
                            aria-pressed={!!p.on}
                            onclick={() => onpill?.(p.key, ri)}
                        >
                            {#if p.icon}<img src={p.icon} alt="" />{/if}
                            {p.label}
                        </button>
                    </span>
                {/each}
                {#if ri === 0 && pillsEnd}
                    <span class="inbox-pill-div"></span>
                    {@render pillsEnd()}
                {/if}
            </div>
        {/each}
        {#if !searchFirst}{@render search()}{/if}
        {#if buttons.length}
            <div class="inbox-actions">
                {#each buttons as b (b.label)}
                    <div class="inbox-slot" class:inbox-slot--hug={b.hug}>
                        {#if b.gold}
                            <FancyButton size="md" href={b.href} onclick={b.onclick} ariaLabel={b.aria} icon={b.icon}>{b.label}</FancyButton>
                        {:else}
                            <svelte:element this={b.href ? "a" : "button"} type={b.href ? undefined : "button"} href={b.href} class="inbox-newmap" class:inbox-newmap--ring={b.ring} aria-label={b.aria} onclick={b.onclick} role={b.href ? "link" : "button"}>
                                <span class="inbox-newmap-badge">{@render b.icon()}</span>
                                <span class="inbox-newmap-label">{b.label}</span>
                            </svelte:element>
                        {/if}
                    </div>
                {/each}
            </div>
        {/if}
    </div>
{/if}

<style>
/* Deliberately non-sticky: sticky chrome clipped the back button and
   fought dragged-row transforms. */
.inbox-chrome {
    display: flex;
    flex-direction: column;
    gap: var(--rt-space-2);
    padding: var(--rt-space-3) 0 var(--rt-space-2);
}

/* Edge to edge: the row cancels the page's gutter so pills slide off the screen, not off the margin. */
.inbox-pills {
    display: flex;
    align-items: center;
    gap: 6px;
    margin: 0 calc(-1 * var(--page-gutter, 0px));
    padding: 2px var(--page-gutter, 0px);
    scroll-padding-inline: var(--page-gutter, 0px);
    overflow-x: auto;
    scrollbar-width: none;
}
.inbox-pill-slot {
    flex: none;
    display: flex;
    align-items: center;
    gap: 6px;
}
.inbox-pill-sep {
    flex: none;
    display: flex;
    color: var(--rt-row-sep);
}
.inbox-pills::-webkit-scrollbar {
    display: none;
}
.inbox-pill {
    flex: none;
    display: flex;
    align-items: center;
    gap: 6px;
    height: 40px;
    padding: 0 13px 0 8px;
    border: 0;
    border-radius: 20px;
    background: transparent;
    box-shadow: inset 0 0 0 1.6px var(--rust);
    color: var(--rust);
    font-family: var(--rt-font-body);
    font-size: 13.5px;
    font-weight: 700;
    letter-spacing: 0.4px;
    text-transform: uppercase;
    white-space: nowrap;
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;
    transition: background 150ms ease;
}
/* With no icon the label sits in the middle. */
.inbox-pill--bare {
    padding: 0 16px;
}
.inbox-pill--chain {
    color: var(--rt-cream);
}
.inbox-pill img {
    width: 26px;
    height: 26px;
    object-fit: contain;
}
/* theme.css inks every [aria-pressed] for a gold FILL; this pill is only tinted. */
.inbox-pill.inbox-pill--on,
.inbox-pill.inbox-pill--on * {
    color: var(--rt-yellow) !important;
    text-shadow: none;
}
.inbox-pill--on {
    background: color-mix(in srgb, var(--rt-yellow) 14%, transparent);
    box-shadow: inset 0 0 0 2px var(--rt-yellow);
}
@media (hover: hover) {
    .inbox-pill:hover {
        background: color-mix(in srgb, currentColor 12%, transparent);
    }
    .inbox-pill.inbox-pill--on:hover {
        background: color-mix(in srgb, currentColor 24%, transparent);
    }
    .inbox-newmap:hover {
        background: rgba(255, 255, 255, 0.08);
    }
    .inbox-newmap--ring:hover {
        background: color-mix(in srgb, var(--rt-yellow) 12%, #000);
    }
    .inbox-search :global(.rt-search:hover:not(:focus-within)) {
        border-color: color-mix(in srgb, var(--rt-cream) 45%, transparent);
    }
}
.inbox-pill-div {
    flex: none;
    width: 2px;
    height: 26px;
    margin: 0 3px;
    border-radius: 1px;
    background: color-mix(in srgb, var(--rt-cream) 22%, transparent);
}

.inbox-search {
    display: flex;
    align-items: stretch;
    gap: var(--rt-space-2);
}
.inbox-search-field {
    flex: 1;
    min-width: 0;
}

.inbox-actions {
    display: flex;
    align-items: stretch;
    gap: var(--rt-space-2);
}
.inbox-slot {
    flex: 1 1 0;
    min-width: 0;
    display: flex;
}
.inbox-slot--hug {
    flex: none;
}

/* Geometry: keep in sync with FancyButton's .fb + .size-md. */
.inbox-newmap {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 100%;
    gap: 10px;
    padding: 0.7rem 1rem;
    font-size: 1.25rem;
    font-weight: 500;
    font-family: "Retreever", sans-serif;
    border-radius: 0.75rem;
    background: transparent;
    border: 1px solid var(--rt-cream);
    box-shadow: 0 2px 0 rgba(0, 0, 0, 0.25);
    cursor: pointer;
    box-sizing: border-box;
    text-decoration: none;
    -webkit-tap-highlight-color: transparent;
    transition:
        transform 80ms ease,
        background 80ms ease;
}
/* Beats the global `body.mobile-app span` colour rules. */
.inbox-newmap,
.inbox-newmap .inbox-newmap-label,
.inbox-newmap .inbox-newmap-badge {
    color: var(--rt-cream);
}
.inbox-newmap--ring {
    background: #000;
    border: 2px solid var(--rt-yellow);
}
.inbox-newmap--ring .inbox-newmap-label {
    color: var(--rt-yellow);
}
.inbox-newmap:active {
    background: rgba(255, 255, 255, 0.1);
    transform: translateY(1px);
}
.inbox-newmap-label {
    display: inline-block;
}
/* Sized by its icon: a fixed box squashed any wider mark. */
.inbox-newmap-badge {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-width: 24px;
    min-height: 24px;
    flex-shrink: 0;
}
</style>
