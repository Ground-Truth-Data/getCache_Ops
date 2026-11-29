<!-- One pill of a nested list: two empty buttons, half each (left folds, right opens its drawer; a side with
     nothing to do is disabled), under one content layer drawn across the whole pill that takes no taps. A steel pill
     is not split: it is a plain track whose own steel buttons are its only taps. Its
     colour is its depth, counted from the NestGroups around it. -->
<script lang="ts" module>
import { getContext, setContext } from "svelte";

const DEPTH = Symbol("nest-depth");
const COLORS = ["var(--rt-fg)", "var(--rt-yellow)", "var(--rust)", "var(--rt-sage)", "var(--rt-dusk-plum)"];
/** 0 outside any NestGroup, 1 in the list, one more inside each NestGroup under it. */
export const listDepth = () => getContext<number>(DEPTH) ?? 0;
export const setNestDepth = (d: number) => setContext(DEPTH, d);
export const depthColor = (d: number) => COLORS[Math.min(Math.max(d, 1), COLORS.length) - 1]!;

const STILL = Symbol("pill-still");
/** Inside a pill a chip is a plain span: its tap belongs to the button around it. A getter, so a pill that gains or
 *  loses a job after mount moves its chips with it. */
export const inPill = (): (() => boolean) => getContext<() => boolean>(STILL) ?? (() => false);
</script>

<script lang="ts">
import type { Snippet } from "svelte";
import GoChevron from "./GoChevron.svelte";

let {
    open,
    ontoggle,
    ongo,
    goLabel,
    small = false,
    detail = false,
    dotted = false,
    dashed = false,
    steel = false,
    bare = false,
    stack,
    glyph,
    children,
    values,
    control,
    corner,
    foot,
    tickBox,
    ontick,
}: {
    /** Set on a pill with children: draws the left chevron. `null` keeps the chevron's space, empty, so a
     *  childless pill lines up with its folding siblings. */
    open?: boolean | null;
    ontoggle?: (e: MouseEvent) => void;
    /** Draws the right ">" and opens the pill's drawer. `null`: nothing to open, and its chips stay plain. */
    ongo?: (() => void) | null;
    goLabel?: string;
    small?: boolean;
    /** A line of small text and one value, never tapped. */
    detail?: boolean;
    /** A calculated value: dotted, unfilled. */
    dotted?: boolean;
    /** An action that holds no value: dashed. */
    dashed?: boolean;
    /** A value you can change right here: a steel track with no halves, no ticks and no ">". Its only tap targets are
     *  the steel buttons the caller puts in it (`button.np-plac`); a display-only value is a span. */
    steel?: boolean;
    /** A right half with no ">": its mark sits in `values` (a star). */
    bare?: boolean;
    /** The label is several rows, centred on the pill. */
    stack?: "middle";
    glyph?: Snippet;
    children: Snippet;
    values?: Snippet;
    /** A field you change right here (an input): the one part of the content layer that takes a tap. */
    control?: Snippet;
    /** Sits in the pill's top right corner, clear of the centred ">". */
    corner?: Snippet;
    /** Sits in the pill's bottom right corner, the corner's mirror under the ">". */
    foot?: Snippet;
    /** Export mode: the tick box, in a column of its own at the left, while the pill slides right past the edge. */
    tickBox?: Snippet;
    ontick?: () => void;
} = $props();

const depth = listDepth();
const color = depthColor(depth);
// Shorter a level down, ending on 42.
const height = `${[54, 48, 42][Math.min(Math.max(depth, 1), 3) - 1]}px`;
const chevron = $derived(!!ongo && !steel && !bare);
const id = $props.id();
setContext(STILL, () => !!(ontoggle || ongo !== undefined));
</script>

<div class="np" class:np--small={small} class:np--detail={detail} class:np--dotted={dotted} class:np--dashed={dashed} class:np--steel={steel} class:np--stack={stack} class:np--go={ongo} class:np--live-main={ontoggle && !ongo} class:np--live-side={ongo && !ontoggle} class:np--tick={ontick} style:--c={color} style:--h={height} style:--np-in={depth - 1}>
    {#if ontick}<button type="button" class="np-tick" aria-label={goLabel} onclick={ontick}>{@render tickBox?.()}</button>{/if}
    {#if !steel}
    <button type="button" class="np-btn np-main" disabled={!ontoggle} aria-hidden={!ontoggle} aria-expanded={open} aria-labelledby="{id}-c" onclick={ontoggle}></button>
    <button type="button" class="np-btn np-side" disabled={!ongo} aria-hidden={!ongo} aria-label={goLabel} aria-labelledby={goLabel ? undefined : `${id}-c`} onclick={ongo}></button>
    {/if}
    <div class="np-content" id="{id}-c">
        <span class="np-face">
            <span class="np-lead">{#if open !== undefined}<span class="np-fold np-chev">{#if open !== null}<GoChevron down={open} />{/if}</span>{/if}{@render glyph?.()}</span>
            <span class="np-label" class:np-label--alone={glyph && !values && !stack && !corner}>{@render children()}</span>
        </span>
        {#if values || chevron || corner || foot}
        <span class="np-tail">
            {@render values?.()}
            {#if chevron || corner || foot}
                <span class="np-end">
                    {#if corner}<span class="np-corner">{@render corner()}</span>{/if}
                    <span class="np-chev np-go">{#if chevron}<GoChevron />{/if}</span>
                    {#if foot}<span class="np-corner np-foot">{@render foot()}</span>{/if}
                </span>
            {/if}
        </span>
        {/if}
        {#if control}<span class="np-ctl">{@render control()}</span>{/if}
    </div>
</div>

<style>
/* Export mode: the list makes room for the tick column (NestGroup), and each tick reaches back past its pill's
   indent to that column, centred on its own row. */
.np-tick {
    position: absolute;
    top: 0;
    bottom: 0;
    left: calc(-1 * (var(--tick-w) + var(--np-in) * var(--ng-step)));
    width: var(--tick-w);
    display: flex;
    align-items: center;
    justify-content: center;
    margin: 0;
    padding: 0 4px 0 0;
    border: 0;
    background: none;
    color: inherit;
    cursor: pointer;
}
/* Both layers share the one grid cell pair, so the content sets the pill's height and the buttons fill it. */
.np {
    position: relative;
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    box-sizing: border-box;
    width: 100%;
    --r: 16px;
    --bw: 1.5px;
    min-height: var(--h);
    border: var(--bw) solid var(--c);
    border-radius: var(--r);
    background: #151515;
    color: var(--rt-fg);
    font-family: var(--rt-font-display);
    font-size: 20px;
}
.np--small {
    font-size: 17px;
}
.np--detail {
    font-size: 18px;
}
.np--dotted {
    border-style: dotted;
    background: none;
}
.np--dotted.np--detail {
    min-height: 36px;
}
.np--dashed {
    min-height: 36px;
    border-style: dashed;
}
.np--stack {
    min-height: 62px;
}
.np--steel {
    --r: 18px;
    min-height: 52px;
    background: linear-gradient(180deg, #3a3a3a 0%, #2c2c2c 100%);
    box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.08);
    font-size: 21px;
}
.np--steel .np-label {
    color: var(--c);
}
.np--steel :global(:where(button)) {
    margin: 0;
    border: 0;
    font: inherit;
    color: inherit;
    cursor: pointer;
}
/* The raised steel button a steel pill's value sits on. */
.np :global(.np-plac) {
    flex: none;
    display: flex;
    align-items: center;
    justify-content: flex-end;
    gap: 4px;
    box-sizing: border-box;
    min-width: 120px;
    height: 42px;
    margin: 5px 0;
    padding: 0 14px;
    border-radius: 13px;
    background: var(--rt-btn-neutral-bg);
    box-shadow: 0 2px 0 #111, 0 3px 8px rgba(0, 0, 0, 0.5), inset 0 1px 0 rgba(255, 255, 255, 0.12);
    color: #fff;
    font-size: 24px;
    text-shadow: 0 1px 0 #000, 0 2px 2px #000;
    white-space: nowrap;
}
.np-btn {
    grid-row: 1;
    margin: 0;
    padding: 0;
    border: 0;
    background: none;
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;
}
/* Each half glows on its own: round on the pill's outer side, straight at the middle. */
.np-main {
    grid-column: 1;
    border-radius: calc(var(--r) - var(--bw)) 0 0 calc(var(--r) - var(--bw));
}
.np-side {
    grid-column: 2;
    border-radius: 0 calc(var(--r) - var(--bw)) calc(var(--r) - var(--bw)) 0;
}
.np-btn:enabled:is(:active, :focus-visible) {
    background: color-mix(in srgb, var(--rust) 28%, transparent);
}
/* The theme squeezes every pressed button; a half that shrank slid its edge off a finger beside the seam, and the
   release fell on the pill, so the tap did nothing. */
.np-btn:active {
    transform: none;
}
@media (hover: hover) {
    .np-btn:enabled:hover {
        background: color-mix(in srgb, var(--rust) 28%, transparent);
    }
    .np--steel :global(button:enabled:hover) {
        filter: brightness(1.2);
    }
}
/* A steel button brightens and lifts under the finger; a display-only placard is a span and stays. */
.np--steel :global(button:enabled:active) {
    filter: brightness(1.2);
    transform: translateY(-1px);
    box-shadow: 0 3px 0 #111, 0 5px 10px rgba(0, 0, 0, 0.35), inset 0 1px 0 rgba(255, 255, 255, 0.18);
}
/* The ticks at halfway, top and bottom edge, where one button ends and the other begins. */
.np::before {
    content: "";
    position: absolute;
    top: 0;
    bottom: 0;
    left: calc(50% - 0.5px);
    width: 1px;
    background: linear-gradient(var(--c), var(--c)) top / 1px 3.5px no-repeat, linear-gradient(var(--c), var(--c)) bottom / 1px 3.5px no-repeat;
    opacity: 0.6;
    pointer-events: none;
}
/* Ticks only hint at the split: half a CSS pixel where the screen has one. */
@media (min-resolution: 2dppx) {
    .np::before {
        transform: scaleX(0.5);
    }
}
/* A steel pill is a plain track, not split: its steel buttons are its only taps. */
.np--steel::before {
    content: none;
}
.np--steel > .np-content {
    pointer-events: auto;
}
.np-content {
    grid-row: 1;
    grid-column: 1 / -1;
    min-width: 0;
    display: flex;
    pointer-events: none;
}
.np-ctl {
    pointer-events: auto;
}
.np-face {
    flex: 1 1 auto;
    min-width: 0;
    display: flex;
    align-items: center;
    gap: 9px;
    padding: 0 12px;
}
.np-face:has(+ :is(.np-tail, .np-ctl)) {
    padding-right: 0;
}
/* Values, then the corner, ">" and foot: 9px from the label and from each other. */
.np-tail {
    flex: none;
    display: flex;
    align-items: center;
    gap: 9px;
    padding-left: 9px;
}
.np-tail:not(:has(> .np-end), :has(+ .np-ctl)) {
    padding-right: 12px;
}
.np-ctl {
    flex: none;
    display: flex;
    align-items: center;
    padding: 0 12px 0 9px;
}
/* Corner above, chevron dead centre, foot below: the corner has no width of its own, so a long one hangs left
   over the pill instead of narrowing its lines. */
.np-end {
    flex: none;
    align-self: stretch;
    display: grid;
    grid-template-rows: 1fr auto 1fr;
    justify-items: end;
    padding-right: 12px;
}
.np-corner {
    align-self: start;
    width: 0;
    margin: 5px -6px 0 0;
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    gap: 2px;
    line-height: 1;
    white-space: nowrap;
}
.np-foot {
    grid-row: 3;
    align-self: end;
    margin: 0 -6px 5px 0;
}
/* GoChevron's 24px box carries its own air, pulled back here. */
.np-chev {
    flex: none;
    display: flex;
    color: var(--c);
}
.np-fold {
    width: 24px;
    margin: 0 -6px 0 -5px;
}
.np-go {
    grid-row: 2;
    margin: -5px -7px -5px -6px;
}
.np-label {
    flex: 1 1 auto;
    min-width: 0;
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
}
.np-lead {
    flex: none;
    display: flex;
    align-items: center;
    gap: 9px;
}
.np-lead:empty {
    display: none;
}
/* A glyph and a plain word, nothing else: the word sits centred across the pill, as on boards D, J and N.
   Both sides keep their content and share what is left evenly; when it is tight the word gives way. A host that
   sets the word at the left (board V's block drawer) sets --np-lone-cols to `max-content minmax(0, 1fr) max-content`. */
.np-content:global(:has(> .np-face > .np-label--alone):not(:has(> .np-face > .np-label--alone > *))) {
    display: grid;
    grid-template-columns: var(--np-lone-cols, minmax(max-content, 1fr) minmax(0, max-content) minmax(max-content, 1fr));
    align-items: center;
    padding: 0 12px;
}
/* One action: the word sits centred over the half that does it, the idle half an empty track that gives way first
   when the word needs the room. Placed from the end on the right, so a host's three columns still fit. */
.np--live-main > .np-content:global(:has(> .np-face > .np-label--alone):not(:has(> .np-face > .np-label--alone > *))) {
    grid-template-columns: var(--np-lone-cols, minmax(max-content, 1fr) max-content minmax(max-content, 1fr) minmax(0, calc(50% + 12px)));
}
.np--live-side > .np-content:global(:has(> .np-face > .np-label--alone):not(:has(> .np-face > .np-label--alone > *))) {
    grid-template-columns: var(--np-lone-cols, minmax(0, calc(50% + 12px)) minmax(max-content, 1fr) max-content minmax(max-content, 1fr));
    justify-content: end;
}
.np--live-side .np-lead {
    grid-column: -4 / -3;
}
.np--live-side .np-label--alone:not(:has(*)) {
    grid-column: -3 / -2;
}
.np--live-side > .np-content:global(:has(> .np-face > .np-label--alone):not(:has(> .np-face > .np-label--alone > *))) .np-end {
    grid-column: -2 / -1;
}
.np-content:global(:has(> .np-face > .np-label--alone):not(:has(> .np-face > .np-label--alone > *))) .np-lead {
    margin-right: 9px;
}
.np-content:global(:has(> .np-face > .np-label--alone):not(:has(> .np-face > .np-label--alone > *))) > :is(.np-face, .np-tail) {
    display: contents;
}
.np-label--alone:not(:has(*)) {
    grid-column: 2;
    text-align: center;
}
.np-content:global(:has(> .np-face > .np-label--alone):not(:has(> .np-face > .np-label--alone > *))) .np-end {
    grid-column: 3;
    justify-self: end;
    margin-left: 9px;
    padding-right: 0;
}
.np--detail .np-label {
    display: flex;
    align-items: center;
    gap: 8px;
    color: var(--rt-yellow);
    font: 500 13px var(--rt-font-meta);
}
.np--dotted .np-label {
    color: var(--rt-fg-muted);
}
.np--stack .np-face {
    padding-block: 6px;
}
.np--stack .np-label {
    display: flex;
    flex-direction: column;
    gap: 4px;
    overflow: visible;
    white-space: normal;
    line-height: 1.15;
}
/* A chip on its own line keeps its own width. */
.np--stack .np-label > :global(.id-pill),
.np--stack .np-label > :global(.id-mark) {
    align-self: flex-start;
}
.np :global(.nest-line) {
    max-width: 100%;
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
}
.np :global(.nest-line.nest-meta) {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 2px 4px;
    overflow: visible;
    white-space: normal;
    overflow-wrap: anywhere;
}
.np :global(.nest-line.nest-meta > *) {
    flex: none;
    max-width: 100%;
}
.np :global(.nest-value) {
    flex: none;
    display: flex;
    align-items: center;
    gap: 4px;
    white-space: nowrap;
}
.np :global(.nest-value--money) {
    color: var(--rt-yellow);
}
.np :global(.nest-muted) {
    color: #9a9a9a;
}
.np :global(.nest-sage),
:global(.nest-sage) {
    color: var(--rt-fg-muted);
}
:global(.nest-time) {
    color: var(--rust);
    font: 500 12px var(--rt-font-meta);
}
:global(.nest-meta) {
    font: 500 13px var(--rt-font-meta);
}
</style>
