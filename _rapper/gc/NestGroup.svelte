<!-- A list of NestPills. The outermost one is the list itself; one inside it holds a pill's children, a depth
     down, hung on a dashed line in the parent's colour. -->
<script lang="ts">
import type { Snippet } from "svelte";
import { depthColor, listDepth, setNestDepth } from "./NestPill.svelte";

let { children }: { children: Snippet } = $props();

const parent = listDepth();
setNestDepth(parent + 1);
</script>

<div class="ng" class:ng--top={!parent} style:--c={parent ? depthColor(parent) : null}>{@render children()}</div>

<style>
.ng {
    display: flex;
    flex-direction: column;
    gap: var(--nest-gap, 8px);
    position: relative;
    --ng-m: 9px;
    --ng-p: 9.5px;
    margin-left: var(--ng-m);
    padding-left: var(--ng-p);
    /* How far one depth sits right of its parent; a pill's export tick reaches back by it. */
    --ng-step: calc(var(--ng-m) + var(--ng-p));
}
/* The line is drawn outside the layout: a border's width snaps to device pixels and would make the step drift. */
.ng::before {
    content: "";
    position: absolute;
    inset: 0 auto 0 0;
    border-left: 1.5px dashed var(--c);
    pointer-events: none;
}
.ng--top {
    margin: 0;
    padding: 0;
    --tick-w: 30px;
    transition: translate 0.25s ease;
}
.ng--top::before {
    content: none;
}
/* Export mode: the tree keeps its exact layout and slides right by the tick column, its right ends past the edge;
   the host clips them. */
.ng--top:has(:global(.np--tick)) {
    translate: var(--tick-w) 0;
}
</style>
