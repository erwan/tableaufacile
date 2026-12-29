<script lang="ts">
  import { getIconPath, type IconName } from "../../../src/icons.js";

  interface Props {
    name: IconName;
    class?: string;
    style?: string;
  }

  let { name, class: className = "h-5 w-5", style }: Props = $props();

  const d = $derived(getIconPath(name));
</script>

{#if d}
  <svg
    viewBox="0 0 24 24"
    fill="currentColor"
    aria-hidden="true"
    class={className}
    {style}
  >
    <path {d} />
  </svg>
{:else}
  <span class="inline-flex items-center justify-center text-[9px] text-slate-300 {className}" {style}>
    ∅
  </span>
{/if}
