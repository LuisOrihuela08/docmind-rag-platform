import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Citation } from '../../core/models/rag.models';

@Component({
  selector: 'app-citations-panel',
  standalone: true,
  imports: [CommonModule],
  template: `
    <aside class="flex h-full w-88 shrink-0 flex-col border-l border-slate-800/80 bg-[#0d1321] text-slate-200">
      <div class="flex items-center justify-between border-b border-slate-800/80 px-5 py-4">
        <div class="flex items-center gap-2">
          <svg class="h-4 w-4 text-indigo-400" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1"/>
          </svg>
          <h2 class="text-sm font-semibold text-white">Fuentes y Citas</h2>
        </div>
        <span class="rounded-full bg-slate-800 px-2.5 py-0.5 text-xs font-medium text-slate-300">
          {{ citations.length }}
        </span>
      </div>

      <div class="flex-1 space-y-3 overflow-y-auto p-4">
        @if (isLoading) {
          <div class="space-y-3">
            @for (i of [1, 2, 3]; track i) {
              <div class="animate-pulse rounded-xl border border-slate-800 bg-slate-900/60 p-4">
                <div class="h-3 w-2/3 rounded bg-slate-800"></div>
                <div class="mt-3 space-y-2">
                  <div class="h-2.5 w-full rounded bg-slate-800/80"></div>
                  <div class="h-2.5 w-5/6 rounded bg-slate-800/80"></div>
                </div>
              </div>
            }
          </div>
        } @else if (citations.length === 0) {
          <div class="flex h-full flex-col items-center justify-center px-4 text-center">
            <div class="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-800/70 text-slate-500">
              <svg class="h-6 w-6" fill="none" stroke="currentColor" stroke-width="1.75" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/>
              </svg>
            </div>
            <p class="text-sm font-medium text-slate-300">Sin citas recuperadas</p>
            <p class="mt-1 text-xs leading-relaxed text-slate-500">
              Cuando realices una consulta, aquí aparecerán los fragmentos exactos y páginas de tus documentos en <code class="text-indigo-400">pgvector</code>.
            </p>
          </div>
        } @else {
          @for (citation of citations; track $index) {
            <article class="rounded-xl border border-slate-800 bg-slate-900/60 p-3.5 transition hover:border-indigo-500/40">
              <div class="flex items-start justify-between gap-2">
                <div class="min-w-0 flex-1">
                  <p class="truncate text-xs font-semibold text-indigo-300" [title]="citation.filename">
                    {{ citation.filename }}
                  </p>
                  <p class="mt-0.5 font-mono text-[10px] text-slate-500">
                    ID: {{ citation.documentId.slice(0, 8) }}...
                  </p>
                </div>
                <span class="shrink-0 rounded-md bg-indigo-500/15 px-2 py-0.5 text-[11px] font-medium text-indigo-300 ring-1 ring-indigo-500/25">
                  Pág. {{ citation.pageNumber }}
                </span>
              </div>
              <p class="mt-2.5 whitespace-pre-line rounded-lg bg-slate-950/70 p-2.5 text-xs leading-relaxed text-slate-300">
                {{ citation.snippet }}
              </p>
            </article>
          }
        }
      </div>
    </aside>
  `,
})
export class CitationsPanelComponent {
  @Input() citations: Citation[] = [];
  @Input() isLoading = false;
}
