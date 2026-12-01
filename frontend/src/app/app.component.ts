import { Component, ElementRef, ViewChild, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ChatService } from './core/services/chat.service';
import { AuthService } from './core/services/auth.service';
import { ChatMessage, ChatRequest, Citation } from './core/models/rag.models';
import { SidebarComponent } from './components/sidebar/sidebar.component';
import { CitationsPanelComponent } from './components/citations-panel/citations-panel.component';
import { LoginComponent } from './components/login/login.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, FormsModule, SidebarComponent, CitationsPanelComponent, LoginComponent],
  templateUrl: './app.component.html',
})
export class AppComponent {
  private readonly chatService = inject(ChatService);
  readonly authService = inject(AuthService);

  @ViewChild('messagesContainer') messagesContainer?: ElementRef<HTMLDivElement>;

  tenantId = 'empresa-1';
  similarityThreshold = 0.35;
  topK = 4;
  userInput = '';

  readonly messages = signal<ChatMessage[]>([]);
  readonly activeCitations = signal<Citation[]>([]);
  readonly isStreaming = signal(false);
  readonly isLoadingCitations = signal(false);

  private abortController?: AbortController;

  readonly samplePrompts = [
    '¿Quién es el cliente, el vendedor y cuál es el sustento de las notas de débito?',
    '¿Qué producto figura en los documentos cargados?',
    'Resume los puntos principales de la documentación de este workspace.',
  ];

  async sendMessage(prefilledPrompt?: string): Promise<void> {
    const query = (prefilledPrompt ?? this.userInput).trim();
    if (!query || this.isStreaming()) {
      return;
    }

    this.userInput = '';

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: query,
      timestamp: new Date(),
    };

    const assistantId = `assistant-${Date.now() + 1}`;
    const assistantMsg: ChatMessage = {
      id: assistantId,
      role: 'assistant',
      content: '',
      timestamp: new Date(),
      isStreaming: true,
    };

    this.messages.update((msgs) => [...msgs, userMsg, assistantMsg]);
    this.isStreaming.set(true);
    this.isLoadingCitations.set(true);
    this.activeCitations.set([]);
    this.scrollToBottom();

    const request: ChatRequest = {
      message: query,
      tenantId: this.tenantId.trim() || 'default',
      similarityThreshold: this.similarityThreshold,
      topK: this.topK,
    };

    // Fetch verifiable citations in parallel
    this.chatService.getCitations(request).subscribe({
      next: (citations) => {
        this.activeCitations.set(citations);
        this.isLoadingCitations.set(false);
        this.messages.update((msgs) =>
          msgs.map((m) => (m.id === assistantId ? { ...m, citations } : m))
        );
      },
      error: () => {
        this.isLoadingCitations.set(false);
      },
    });

    // Stream LLM response via SSE
    this.abortController = new AbortController();
    await this.chatService.streamChat(
      request,
      {
        onChunk: (chunk) => {
          this.messages.update((msgs) =>
            msgs.map((m) =>
              m.id === assistantId ? { ...m, content: m.content + chunk } : m
            )
          );
          this.scrollToBottom();
        },
        onComplete: () => {
          this.messages.update((msgs) =>
            msgs.map((m) =>
              m.id === assistantId ? { ...m, isStreaming: false } : m
            )
          );
          this.isStreaming.set(false);
          this.scrollToBottom();
        },
        onError: (errorMessage) => {
          this.messages.update((msgs) =>
            msgs.map((m) =>
              m.id === assistantId
                ? {
                    ...m,
                    content: m.content
                      ? `${m.content}\n\n[Error: ${errorMessage}]`
                      : errorMessage,
                    isStreaming: false,
                    isError: true,
                  }
                : m
            )
          );
          this.isStreaming.set(false);
        },
      },
      this.abortController.signal
    );
  }

  stopStreaming(): void {
    this.abortController?.abort();
  }

  selectMessageCitations(msg: ChatMessage): void {
    if (msg.citations) {
      this.activeCitations.set(msg.citations);
    }
  }

  clearChat(): void {
    this.stopStreaming();
    this.messages.set([]);
    this.activeCitations.set([]);
  }

  onAuthenticated(): void {
    const userTenant = this.authService.currentUser()?.tenantId;
    if (userTenant) {
      this.tenantId = userTenant;
    }
  }

  signOut(): void {
    this.clearChat();
    this.authService.signOut();
  }

  onKeyDown(event: KeyboardEvent): void {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      this.sendMessage();
    }
  }

  private scrollToBottom(): void {
    setTimeout(() => {
      const el = this.messagesContainer?.nativeElement;
      if (el) {
        el.scrollTop = el.scrollHeight;
      }
    }, 0);
  }
}
