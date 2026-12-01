import { Component, EventEmitter, Input, Output, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DocumentService } from '../../core/services/document.service';
import { UploadedDocItem } from '../../core/models/rag.models';

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <aside class="flex h-full w-80 shrink-0 flex-col border-r border-slate-800/80 bg-[#0d1321] text-slate-200">
      <!-- Brand Header -->
      <div class="flex items-center gap-3 border-b border-slate-800/80 px-5 py-4">
        <div class="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600/20 text-indigo-400 ring-1 ring-indigo-500/30">
          <svg class="h-5 w-5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"/>
          </svg>
        </div>
        <div>
          <h1 class="text-base font-semibold tracking-tight text-white">DocMind</h1>
          <p class="text-[11px] font-medium uppercase tracking-wider text-indigo-400">Enterprise RAG</p>
        </div>
      </div>

      <!-- Scrollable Controls -->
      <div class="flex-1 space-y-6 overflow-y-auto px-5 py-5">
        <!-- Tenant Selector -->
        <section class="space-y-2">
          <label class="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-slate-400">
            <span>Workspace / Tenant</span>
            <span class="rounded bg-emerald-500/10 px-1.5 py-0.5 text-[10px] font-medium text-emerald-400 ring-1 ring-emerald-500/20">
              Multi-Tenant
            </span>
          </label>
          <input
            type="text"
            [ngModel]="tenantId"
            (ngModelChange)="tenantIdChange.emit($event)"
            placeholder="ej. empresa-1"
            class="w-full rounded-lg border border-slate-700/80 bg-slate-900/90 px-3 py-2 text-sm text-white placeholder-slate-500 transition focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          />
          <div class="flex flex-wrap gap-1.5 pt-0.5">
            @for (preset of tenantPresets; track preset) {
              <button
                type="button"
                (click)="tenantIdChange.emit(preset)"
                [class]="tenantId === preset
                  ? 'rounded-md bg-indigo-600/25 px-2 py-1 text-xs font-medium text-indigo-300 ring-1 ring-indigo-500/50'
                  : 'rounded-md bg-slate-800/70 px-2 py-1 text-xs text-slate-400 hover:bg-slate-800 hover:text-slate-200'"
              >
                {{ preset }}
              </button>
            }
          </div>
        </section>

        <!-- Document Upload Zone -->
        <section class="space-y-2.5">
          <div class="flex items-center justify-between">
            <span class="text-xs font-semibold uppercase tracking-wider text-slate-400">Ingesta de Documentos</span>
            <span class="text-[11px] text-slate-500">S3 → SQS</span>
          </div>

          <label
            (dragover)="onDragOver($event)"
            (dragleave)="onDragLeave($event)"
            (drop)="onDrop($event)"
            [class]="isDragging()
              ? 'flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-indigo-400 bg-indigo-500/10 px-4 py-6 text-center transition'
              : 'flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-slate-700 bg-slate-900/50 px-4 py-6 text-center transition hover:border-indigo-500/60 hover:bg-slate-900'"
          >
            <svg class="mb-2 h-7 w-7 text-indigo-400" fill="none" stroke="currentColor" stroke-width="1.75" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"/>
            </svg>
            <span class="text-xs font-medium text-slate-200">Arrastra o haz clic para subir</span>
            <span class="mt-1 text-[11px] text-slate-500">PDF, DOCX, MD o TXT (máx. 25 MB)</span>
            <input
              type="file"
              accept=".pdf,.docx,.md,.txt"
              class="hidden"
              (change)="onFileSelected($event)"
            />
          </label>

          <!-- Uploaded Documents History -->
          @if (uploadedDocs().length > 0) {
            <div class="space-y-1.5 pt-1">
              @for (doc of uploadedDocs(); track doc.documentId) {
                <div class="flex items-start gap-2.5 rounded-lg border border-slate-800 bg-slate-900/70 p-2.5">
                  <svg class="mt-0.5 h-4 w-4 shrink-0 text-slate-400" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/>
                  </svg>
                  <div class="min-w-0 flex-1">
                    <p class="truncate text-xs font-medium text-slate-200" [title]="doc.filename">{{ doc.filename }}</p>
                    <div class="mt-1 flex items-center gap-2">
                      <span class="text-[10px] text-slate-500">{{ doc.tenantId }}</span>
                      @if (doc.status === 'UPLOADING') {
                        <span class="rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-medium text-amber-300">Subiendo...</span>
                      } @else if (doc.status === 'QUEUED') {
                        <span class="rounded bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-medium text-emerald-300">Encolado SQS</span>
                      } @else {
                        <span class="rounded bg-rose-500/15 px-1.5 py-0.5 text-[10px] font-medium text-rose-300">Error</span>
                      }
                    </div>
                  </div>
                </div>
              }
            </div>
          }
        </section>

        <!-- RAG Search Parameters -->
        <section class="space-y-3 rounded-xl border border-slate-800/90 bg-slate-900/40 p-3.5">
          <span class="block text-xs font-semibold uppercase tracking-wider text-slate-400">Parámetros RAG</span>

          <div class="space-y-1">
            <div class="flex justify-between text-xs">
              <span class="text-slate-400">Similarity Threshold</span>
              <span class="font-mono font-medium text-indigo-300">{{ similarityThreshold | number:'1.2-2' }}</span>
            </div>
            <input
              type="range"
              min="0.1"
              max="0.9"
              step="0.05"
              [ngModel]="similarityThreshold"
              (ngModelChange)="similarityThresholdChange.emit(+$event)"
              class="h-1.5 w-full cursor-pointer appearance-none rounded-lg bg-slate-700 accent-indigo-500"
            />
          </div>

          <div class="space-y-1">
            <div class="flex justify-between text-xs">
              <span class="text-slate-400">Top-K Chunks</span>
              <span class="font-mono font-medium text-indigo-300">{{ topK }}</span>
            </div>
            <input
              type="range"
              min="1"
              max="10"
              step="1"
              [ngModel]="topK"
              (ngModelChange)="topKChange.emit(+$event)"
              class="h-1.5 w-full cursor-pointer appearance-none rounded-lg bg-slate-700 accent-indigo-500"
            />
          </div>
        </section>
      </div>

      <!-- Footer -->
      <div class="border-t border-slate-800/80 px-5 py-3 text-[11px] text-slate-500">
        Spring AI · pgvector · SSE Streaming
      </div>
    </aside>
  `,
})
export class SidebarComponent {
  private readonly documentService = inject(DocumentService);

  @Input() tenantId = 'empresa-1';
  @Output() tenantIdChange = new EventEmitter<string>();

  @Input() similarityThreshold = 0.35;
  @Output() similarityThresholdChange = new EventEmitter<number>();

  @Input() topK = 4;
  @Output() topKChange = new EventEmitter<number>();

  readonly tenantPresets = ['empresa-1', 'empresa-2', 'rrhh'];
  readonly isDragging = signal(false);
  readonly uploadedDocs = signal<UploadedDocItem[]>([]);

  onDragOver(event: DragEvent): void {
    event.preventDefault();
    this.isDragging.set(true);
  }

  onDragLeave(event: DragEvent): void {
    event.preventDefault();
    this.isDragging.set(false);
  }

  onDrop(event: DragEvent): void {
    event.preventDefault();
    this.isDragging.set(false);
    const file = event.dataTransfer?.files?.[0];
    if (file) {
      this.uploadFile(file);
    }
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (file) {
      this.uploadFile(file);
      input.value = '';
    }
  }

  private uploadFile(file: File): void {
    const tempId = `temp-${Date.now()}`;
    const activeTenant = this.tenantId.trim() || 'default';

    const tempItem: UploadedDocItem = {
      documentId: tempId,
      filename: file.name,
      tenantId: activeTenant,
      status: 'UPLOADING',
      uploadedAt: new Date(),
    };

    this.uploadedDocs.update((list) => [tempItem, ...list]);

    this.documentService.uploadDocument(file, activeTenant).subscribe({
      next: (res) => {
        this.uploadedDocs.update((list) =>
          list.map((item) =>
            item.documentId === tempId
              ? {
                  ...item,
                  documentId: res.documentId,
                  status: 'QUEUED',
                }
              : item
          )
        );
      },
      error: (err) => {
        this.uploadedDocs.update((list) =>
          list.map((item) =>
            item.documentId === tempId
              ? {
                  ...item,
                  status: 'ERROR',
                  errorMessage: err?.message ?? 'Error al subir el documento',
                }
              : item
          )
        );
      },
    });
  }
}
