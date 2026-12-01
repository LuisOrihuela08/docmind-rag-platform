import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { DocumentUploadResponse } from '../models/rag.models';
import { AuthService } from './auth.service';

@Injectable({
  providedIn: 'root',
})
export class DocumentService {
  private readonly http = inject(HttpClient);
  private readonly authService = inject(AuthService);

  uploadDocument(file: File, tenantId: string): Observable<DocumentUploadResponse> {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('tenantId', tenantId);
    return this.http.post<DocumentUploadResponse>(
      `${this.authService.getApiBaseUrl()}/documents/upload`,
      formData
    );
  }
}
