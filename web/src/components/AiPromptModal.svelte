<script lang="ts">
  import { ICON_CATALOG } from "../../../src/icons.js";
  import type { Panel } from "../../../src/panel.js";
  import {
    buildAiPrompt,
    buildProviderUrl,
    encodePanelToHash,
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
  let promptCopied = $state<boolean>(false);
  let linkCopied = $state<boolean>(false);
  let showPreview = $state<boolean>(false);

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

  const aiProviders: Array<{ id: AiProviderId; name: string }> = [
    { id: "chatgpt", name: "ChatGPT" },
    { id: "gemini", name: "Gemini" },
    { id: "claude", name: "Claude" },
    { id: "mistral", name: "Mistral Le Chat" },
  ];

  const modes: Array<{
    id: AiPromptMode;
    icon: string;
    title: string;
    desc: string;
  }> = [
    {
      id: "photo",
      icon: "📸",
      title: "Depuis une photo",
      desc: "Prenez votre tableau en photo, l'IA lit chaque rangée.",
    },
    {
      id: "text",
      icon: "📝",
      title: "Description libre",
      desc: "Décrivez vos disjoncteurs en vrac, l'IA structure tout.",
    },
    {
      id: "edit",
      icon: "✨",
      title: "Modifier ce tableau",
      desc: "Inclut votre YAML actuel (recolorer, passer en 1.8cm…).",
    },
  ];

  async function copyPrompt(): Promise<boolean> {
    try {
      await navigator.clipboard.writeText(promptText);
      promptCopied = true;
      setTimeout(() => (promptCopied = false), 2200);
      return true;
    } catch {
      return false;
    }
  }

  async function copyAndOpenProvider(provider: AiProviderId) {
    await copyPrompt();
    const targetUrl = buildProviderUrl(provider, promptText);
    window.open(targetUrl, "_blank", "noopener,noreferrer");
  }

  async function copyShareLink() {
    try {
      const shareUrl = `${originUrl}/editeur${encodePanelToHash(panel)}`;
      await navigator.clipboard.writeText(shareUrl);
      linkCopied = true;
      setTimeout(() => (linkCopied = false), 2200);
    } catch {
      // Clipboard unavailable
    }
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
      class="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xl"
    >
      <!-- Header -->
      <div class="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
        <div>
          <h2 id="ai-modal-title" class="text-sm font-bold text-slate-900">
            ✨ Utiliser avec votre IA (ChatGPT, Gemini, Claude, Le Chat…)
          </h2>
          <p class="text-xs text-slate-500">
            100 % gratuit et privé : utilisez votre propre compte IA, puis ouvrez le lien généré ou collez le YAML.
          </p>
        </div>
        <button
          type="button"
          onclick={onClose}
          aria-label="Fermer l'assistant IA"
          class="rounded-md border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-50"
        >
          Fermer
        </button>
      </div>

      <!-- Body -->
      <div class="space-y-4 overflow-y-auto p-5 text-xs text-slate-700">
        <!-- Mode selector -->
        <div>
          <div class="mb-2 font-bold text-slate-900">1. Choisissez votre point de départ</div>
          <div class="grid grid-cols-1 gap-2 sm:grid-cols-3">
            {#each modes as m}
              <button
                type="button"
                onclick={() => (mode = m.id)}
                class="rounded-lg border p-3 text-left transition {mode === m.id
                  ? 'border-[#186b9c] bg-[#e6f2f9] ring-1 ring-[#186b9c]'
                  : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'}"
              >
                <div class="font-bold text-slate-900">{m.icon} {m.title}</div>
                <div class="mt-0.5 text-[11px] leading-snug text-slate-600">{m.desc}</div>
              </button>
            {/each}
          </div>
        </div>

        <!-- Options & context summary -->
        <div class="rounded-lg border border-slate-200 bg-slate-50 p-3">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <span class="text-[11.5px] text-slate-600">
              Format <code class="font-semibold text-slate-900">{panel.format}</code>
              · <code class="font-semibold text-slate-900">{panel.modulesPerRow ?? "libre"}</code> modules/rangée
              · {#if inlineSpec}
                doc complète incluse (<strong>{ICON_CATALOG.length} icônes</strong>)
              {:else}
                pointe vers <code class="font-semibold text-slate-900">/llms.txt</code> (prompt court)
              {/if}
            </span>
          </div>

          <label class="mt-2.5 flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-800">
            <input
              type="checkbox"
              bind:checked={includeClickableLink}
              class="h-3.5 w-3.5 rounded border-slate-300 text-[#186b9c]"
            />
            <span>
              Demander un <strong>lien cliquable « Ouvrir dans TableauFacile »</strong> (en plus du YAML de secours)
            </span>
          </label>

          <label class="mt-1.5 flex cursor-pointer items-center gap-2 text-xs text-slate-600">
            <input
              type="checkbox"
              bind:checked={inlineSpec}
              class="h-3.5 w-3.5 rounded border-slate-300 text-[#186b9c]"
            />
            <span>
              Inclure toute la doc dans le prompt (utile si votre IA n'a pas accès à Internet)
            </span>
          </label>
        </div>

        <!-- Primary action + AI shortcuts -->
        <div>
          <div class="mb-2 font-bold text-slate-900">2. Copiez le prompt et ouvrez votre IA</div>
          <div class="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onclick={copyPrompt}
              class="inline-flex items-center gap-1.5 rounded-md bg-[#186b9c] px-4 py-2 text-xs font-bold text-white shadow-2xs transition hover:bg-[#13567e]"
            >
              <span>{promptCopied ? "✓ Prompt copié ! Collez-le dans votre IA" : "📋 Copier le prompt complet"}</span>
            </button>

            <button
              type="button"
              onclick={() => (showPreview = !showPreview)}
              class="rounded-md border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
            >
              {showPreview ? "Masquer le prompt" : "Voir le prompt"}
            </button>
          </div>

          <div class="mt-3 flex flex-wrap items-center gap-1.5">
            <span class="mr-1 text-[11px] text-slate-500">Copier et ouvrir :</span>
            {#each aiProviders as provider}
              <button
                type="button"
                onclick={() => copyAndOpenProvider(provider.id)}
                class="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11.5px] font-semibold text-slate-700 hover:border-[#186b9c] hover:text-[#186b9c]"
              >
                {provider.name} ↗
              </button>
            {/each}
          </div>
        </div>

        {#if showPreview}
          <pre class="max-h-56 overflow-auto rounded-lg bg-[#1b2130] p-3 font-mono text-[11px] leading-relaxed text-slate-200">{promptText}</pre>
        {/if}

        <!-- Step 3 tip -->
        <div class="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-emerald-950">
          <div class="font-bold">3. Récupérer le résultat dans TableauFacile</div>
          <ul class="mt-1 list-disc space-y-1 pl-4 text-[11.5px] leading-relaxed">
            <li>
              Cliquez directement sur le lien <strong>Ouvrir dans TableauFacile</strong> généré par l'IA, <em>ou</em>
            </li>
            <li>
              Collez la réponse de l'IA dans l'éditeur <strong>YAML</strong> : les balises
              <code>```yaml</code> et le texte autour sont nettoyés automatiquement.
            </li>
            <li>
              Si une erreur apparaît, cliquez sur <strong>« Copier les erreurs pour l'IA »</strong> dans le panneau YAML.
            </li>
          </ul>
        </div>
      </div>

      <!-- Footer -->
      <div class="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-slate-50 px-5 py-3 text-[11.5px]">
        <div class="flex items-center gap-3">
          <button
            type="button"
            onclick={copyShareLink}
            class="font-semibold text-[#186b9c] hover:underline"
          >
            {linkCopied ? "✓ Lien du tableau copié !" : "🔗 Copier le lien direct de ce tableau"}
          </button>
          <a
            href="/llms.txt"
            target="_blank"
            rel="noopener noreferrer"
            class="text-slate-500 hover:text-slate-800 hover:underline"
          >
            Spec <code>/llms.txt</code> ↗
          </a>
        </div>
        <button
          type="button"
          onclick={onClose}
          class="rounded-md border border-slate-300 bg-white px-3 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
        >
          Fermer
        </button>
      </div>
    </div>
  </div>
{/if}
