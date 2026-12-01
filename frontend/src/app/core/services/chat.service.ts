import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ChatRequest, Citation } from '../models/rag.models';
import { AuthService } from './auth.service';

export interface StreamCallbacks {
  onChunk: (chunk: string) => void;
  onComplete: () => void;
  onError: (errorMessage: string) => void;
}

@Injectable({
  providedIn: 'root',
})
export class ChatService {
  private readonly http = inject(HttpClient);
  private readonly authService = inject(AuthService);
  private readonly baseUrl = `${environment.apiBaseUrl}/chat`;

  getCitations(request: ChatRequest): Observable<Citation[]> {
    return this.http.post<Citation[]>(`${this.baseUrl}/citations`, request);
  }

  async streamChat(
    request: ChatRequest,
    callbacks: StreamCallbacks,
    signal?: AbortSignal
  ): Promise<void> {
    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        Accept: 'text/event-stream',
      };
      const token = this.authService.getAccessToken();
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const response = await fetch(`${this.baseUrl}/stream`, {
        method: 'POST',
        headers,
        body: JSON.stringify(request),
        signal,
      });

      if (!response.ok) {
        callbacks.onError(`Error del servidor (HTTP ${response.status})`);
        return;
      }

      if (!response.body) {
        callbacks.onError('El servidor no devolvió un flujo de eventos.');
        return;
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder('utf-8');
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) {
          break;
        }

        buffer += decoder.decode(value, { stream: true });
        const events = buffer.split(/\r?\n\r?\n/);
        buffer = events.pop() ?? '';

        for (const rawEvent of events) {
          if (!rawEvent.trim()) {
            continue;
          }
          const shouldStop = this.processSseEvent(rawEvent, callbacks);
          if (shouldStop) {
            return;
          }
        }
      }

      if (buffer.trim()) {
        this.processSseEvent(buffer, callbacks);
      }

      callbacks.onComplete();
    } catch (err: unknown) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        callbacks.onComplete();
        return;
      }
      const message =
        err instanceof Error
          ? err.message
          : 'No se pudo conectar con el servidor de DocMind.';
      callbacks.onError(message);
    }
  }

  private processSseEvent(rawEvent: string, callbacks: StreamCallbacks): boolean {
    const lines = rawEvent.split(/\r?\n/);
    let eventName = 'message';
    const dataLines: string[] = [];

    for (const line of lines) {
      if (line.startsWith('event:')) {
        eventName = line.slice(6).trim();
      } else if (line.startsWith('data:')) {
        // Spring SSE puts a single space or no space after "data:"
        const value = line.startsWith('data: ') ? line.slice(6) : line.slice(5);
        dataLines.push(value);
      }
    }

    const payload = dataLines.join('\n');

    if (eventName === 'complete' || payload === '[DONE]') {
      callbacks.onComplete();
      return true;
    }

    if (eventName === 'error') {
      callbacks.onError(payload || 'Error procesando la respuesta en streaming.');
      return true;
    }

    if (dataLines.length > 0) {
      callbacks.onChunk(payload);
    }

    return false;
  }
}
