<script lang="ts">
  interface Props {
    pdfUrl: string | null;
    pages: number;
    filename: string;
    onClose: () => void;
    onDownload: () => void;
  }

  let { pdfUrl, pages, filename, onClose, onDownload }: Props = $props();

  function handleKeydown(event: KeyboardEvent) {
    if (event.key === "Escape" && pdfUrl) {
      onClose();
    }
  }
</script>

<svelte:window onkeydown={handleKeydown} />

{#if pdfUrl}
  <div
    class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs"
    role="dialog"
    aria-modal="true"
    aria-label="Aperçu du PDF"
  >
    <div class="flex h-[88vh] w-full max-w-5xl flex-col overflow-hidden rounded-xl bg-white shadow-2xl">
      <div class="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-4 py-3">
        <div>
          <h2 class="text-sm font-bold text-slate-900">Aperçu PDF — {filename}</h2>
          <p class="text-xs text-slate-500">
            {pages} page{pages > 1 ? "s" : ""} · Format A4 paysage ·
            <strong class="text-slate-700">
              Imprimer à 100 % (« Taille réelle »), jamais « Ajuster à la page »
            </strong>
          </p>
        </div>

        <div class="flex items-center gap-2">
          <button
            type="button"
            onclick={onDownload}
            class="rounded-md bg-[#186b9c] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#13567e]"
          >
            ↓ Télécharger le PDF
          </button>
          <button
            type="button"
            onclick={onClose}
            class="rounded-md border border-slate-300 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            Fermer
          </button>
        </div>
      </div>

      <iframe src={pdfUrl} title="Aperçu PDF généré" class="h-full w-full flex-1 bg-slate-200"></iframe>
    </div>
  </div>
{/if}
