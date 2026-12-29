<script lang="ts">
  import { ICON_CATALOG } from "../../../src/icons.js";
  import type { Panel } from "../../../src/panel.js";
  import {
    buildAiPrompt,
    buildProviderUrl,
    SITE_URL,
    type AiPromptMode,
    type AiProviderId,
  } from "../lib/ai.js";

  interface Props {
    open: boolean;
    panel: Panel;
    yamlText: string;
    onClose: () => void;
  }

  let { open, panel, yamlText, onClose }: Props = $props();

  let mode = $state<AiPromptMode>("photo");
  let includeClickableLink = $state<boolean>(true);
  let inlineSpec = $state<boolean>(false);
  let showPreview = $state<boolean>(false);
  let feedback = $state<string | null>(null);
  let feedbackTimer: ReturnType<typeof setTimeout> | undefined;

  const originUrl = $derived(
    typeof window !== "undefined" && window.location.origin.startsWith("http")
      ? window.location.origin
      : SITE_URL,
  );

  const promptText = $derived(
    buildAiPrompt({
      mode,
      format: panel.format,
      modulesPerRow: panel.modulesPerRow,
      currentYaml: yamlText,
      includeClickableLink,
      inlineSpec,
      siteUrl: originUrl,
    }),
  );

  const canPrefillQuery = $derived(promptText.length <= 2000);

  const modeHints: Record<AiPromptMode, string> = {
    photo: "Envoyez une photo de votre tableau pour générer chaque rangée.",
    text: "Listez vos circuits en texte libre (ex. « diff 40A, plaques 32A, four 20A… »).",
    edit: "Inclut le YAML actuel pour demander des retouches (couleurs, format 1.8cm…).",
  };

  const modes: Array<{ id: AiPromptMode; label: string }> = [
    { id: "photo", label: "Photo" },
    { id: "text", label: "Description" },
    { id: "edit", label: "Modifier" },
  ];

  const aiProviders: Array<{
    id: AiProviderId;
    name: string;
    supportsPrefill: boolean;
  }> = [
    { id: "chatgpt", name: "ChatGPT", supportsPrefill: true },
    { id: "claude", name: "Claude", supportsPrefill: true },
    { id: "gemini", name: "Gemini", supportsPrefill: false },
    { id: "mistral", name: "Mistral Le Chat", supportsPrefill: false },
  ];

  function showFeedback(message: string) {
    feedback = message;
    if (feedbackTimer) clearTimeout(feedbackTimer);
    feedbackTimer = setTimeout(() => {
      feedback = null;
    }, 3200);
  }

  async function copyPromptToClipboard(): Promise<boolean> {
    try {
      await navigator.clipboard.writeText(promptText);
      return true;
    } catch {
      return false;
    }
  }

  async function handleCopyOnly() {
    const ok = await copyPromptToClipboard();
    showFeedback(
      ok
        ? "✓ Prompt copié dans le presse-papiers."
        : "Impossible d'accéder au presse-papiers — utilisez « Voir le prompt ».",
    );
  }

  async function copyAndOpenProvider(provider: {
    id: AiProviderId;
    name: string;
    supportsPrefill: boolean;
  }) {
    await copyPromptToClipboard();
    const prefilled = provider.supportsPrefill && canPrefillQuery;
    showFeedback(
      prefilled
        ? `✓ Prompt copié et pré-rempli dans ${provider.name}.`
        : `✓ Prompt copié — collez-le dans ${provider.name} (⌘V / Ctrl+V).`,
    );
    const targetUrl = buildProviderUrl(provider.id, promptText);
    window.open(targetUrl, "_blank", "noopener,noreferrer");
  }

  function handleKeydown(event: KeyboardEvent) {
    if (event.key === "Escape" && open) {
      onClose();
    }
  }
</script>

<svelte:window onkeydown={handleKeydown} />

{#if open}
  <!-- svelte-ignore a11y_click_events_have_key_events -->
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <div
    class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 p-4 backdrop-blur-xs"
    onclick={(e) => {
      if (e.target === e.currentTarget) onClose();
    }}
  >
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="ai-modal-title"
      class="flex max-h-[90vh] w-full max-w-[470px] flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xl"
    >
      <!-- Header -->
      <div class="flex items-center justify-between border-b border-slate-200 px-5 py-3">
        <h2 id="ai-modal-title" class="text-sm font-bold text-slate-900">
          Prompt IA
        </h2>
        <button
          type="button"
          onclick={onClose}
          aria-label="Fermer"
          title="Fermer (Échap)"
          class="inline-flex h-7 w-7 items-center justify-center rounded-md text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
        >
          ✕
        </button>
      </div>

      <!-- Body -->
      <div class="space-y-3.5 overflow-y-auto px-5 py-4 text-xs text-slate-700">
        <!-- Mode segmented control -->
        <div>
          <div
            role="tablist"
            aria-label="Point de départ"
            class="grid grid-cols-3 gap-0.5 rounded-lg border border-slate-200 bg-slate-100 p-0.5"
          >
            {#each modes as m}
              <button
                type="button"
                role="tab"
                aria-selected={mode === m.id}
                onclick={() => (mode = m.id)}
                class="rounded-md px-2 py-1.5 text-xs font-semibold transition {mode === m.id
                  ? 'bg-white text-slate-900 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'}"
              >
                {m.label}
              </button>
            {/each}
          </div>
          <p class="mt-2 px-0.5 text-xs leading-snug text-slate-600">
            {modeHints[mode]}
          </p>
        </div>

        <!-- Primary launch grid -->
        <div>
          <div class="mb-2 text-xs font-bold text-slate-900">Copier et ouvrir</div>
          <div class="grid grid-cols-2 gap-2">
            {#each aiProviders as provider}
              <button
                type="button"
                onclick={() => copyAndOpenProvider(provider)}
                class="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-left transition hover:border-[#186b9c] hover:bg-[#e6f2f9]/60"
              >
                <span>
                  <span class="block text-xs font-bold text-slate-900">{provider.name}</span>
                  <span class="block text-[10.5px] text-slate-500">
                    {provider.supportsPrefill && canPrefillQuery ? "Pré-rempli" : "À coller (⌘V)"}
                  </span>
                </span>
                <span class="text-xs font-bold text-slate-400" aria-hidden="true">↗</span>
              </button>
            {/each}
          </div>
        </div>

        {#if feedback}
          <div
            role="status"
            class="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-[11.5px] font-semibold text-emerald-800"
          >
            {feedback}
          </div>
        {/if}

        <!-- Secondary row -->
        <div class="flex items-center gap-2 pt-0.5">
          <button
            type="button"
            onclick={handleCopyOnly}
            class="flex-1 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-slate-400 hover:bg-slate-50"
          >
            Copier le prompt
          </button>
          <button
            type="button"
            onclick={() => (showPreview = !showPreview)}
            class="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-slate-400 hover:bg-slate-50"
          >
            {showPreview ? "Masquer" : "Voir le prompt"}
          </button>
        </div>

        {#if showPreview}
          <pre class="max-h-48 overflow-auto rounded-lg bg-[#1b2130] p-3 font-mono text-[11px] leading-relaxed text-slate-200">{promptText}</pre>
        {/if}

        <!-- Collapsible options -->
        <details class="group border-t border-slate-100 pt-2.5">
          <summary
            class="flex cursor-pointer list-none items-center justify-between text-[11.5px] font-semibold text-slate-500 select-none hover:text-slate-900 [&::-webkit-details-marker]:hidden"
          >
            <span>
              Options
              <span class="font-normal text-slate-400">
                ({panel.format} · {panel.modulesPerRow ?? "libre"} mod.)
              </span>
            </span>
            <span class="text-[11px] transition-transform group-open:rotate-90" aria-hidden="true">▸</span>
          </summary>

          <div class="mt-2.5 space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-3 text-[11.5px] text-slate-600">
            <div class="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2 text-[11px]">
              <span>
                Format <strong class="text-slate-900">{panel.format}</strong>
                · <strong class="text-slate-900">{panel.modulesPerRow ?? "libre"}</strong> modules/rangée
                {#if inlineSpec}
                  · {ICON_CATALOG.length} icônes
                {/if}
              </span>
              <a
                href="/llms.txt"
                target="_blank"
                rel="noopener noreferrer"
                class="font-semibold text-[#186b9c] hover:underline"
              >
                Spec /llms.txt ↗
              </a>
            </div>

            <label class="flex cursor-pointer items-center gap-2 text-slate-700">
              <input
                type="checkbox"
                bind:checked={includeClickableLink}
                class="h-3.5 w-3.5 rounded border-slate-300 text-[#186b9c]"
              />
              <span>Demander un lien « Ouvrir dans TableauFacile »</span>
            </label>

            <label class="flex cursor-pointer items-center gap-2 text-slate-600">
              <input
                type="checkbox"
                bind:checked={inlineSpec}
                class="h-3.5 w-3.5 rounded border-slate-300 text-[#186b9c]"
              />
              <span>Inclure la doc dans le prompt (IA sans accès Internet)</span>
            </label>
          </div>
        </details>
      </div>

      <!-- Footer hint -->
      <div class="border-t border-slate-200 bg-slate-50 px-5 py-2.5 text-[11.5px] text-slate-500">
        Ensuite, ouvrez le lien renvoyé par l'IA ou collez sa réponse dans l'éditeur
        <strong class="font-semibold text-slate-700">YAML</strong>.
      </div>
    </div>
  </div>
{/if}
