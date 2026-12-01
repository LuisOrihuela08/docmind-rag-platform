import { Injectable, computed, signal } from '@angular/core';
import { environment } from '../../../environments/environment';

export interface AuthUser {
  email: string;
  tenantId?: string;
}

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private static readonly TOKEN_KEY = 'docmind_access_token';
  private static readonly ID_TOKEN_KEY = 'docmind_id_token';
  private static readonly CLIENT_ID_KEY = 'docmind_cognito_client_id';
  private static readonly API_URL_KEY = 'docmind_api_base_url';

  readonly authRequired =
    environment.authRequired ||
    (typeof window !== 'undefined' &&
      window.location.hostname !== 'localhost' &&
      window.location.hostname !== '127.0.0.1');

  private readonly accessTokenSignal = signal<string | null>(
    sessionStorage.getItem(AuthService.TOKEN_KEY)
  );
  private readonly userSignal = signal<AuthUser | null>(this.restoreUser());

  readonly isAuthenticated = computed(
    () => !this.authRequired || !!this.accessTokenSignal()
  );
  readonly currentUser = computed(() => this.userSignal());

  getAccessToken(): string | null {
    return this.accessTokenSignal();
  }

  getClientId(): string {
    const stored = localStorage.getItem(AuthService.CLIENT_ID_KEY);
    if (stored) {
      return stored;
    }
    if (environment.cognitoClientId && !environment.cognitoClientId.startsWith('__')) {
      return environment.cognitoClientId;
    }
    return '';
  }

  setClientId(clientId: string): void {
    const trimmed = clientId.trim();
    if (trimmed) {
      localStorage.setItem(AuthService.CLIENT_ID_KEY, trimmed);
    } else {
      localStorage.removeItem(AuthService.CLIENT_ID_KEY);
    }
  }

  getApiBaseUrl(): string {
    const stored = localStorage.getItem(AuthService.API_URL_KEY);
    if (stored) {
      return stored.replace(/\/+$/, '');
    }
    return environment.apiBaseUrl.replace(/\/+$/, '');
  }

  setApiBaseUrl(url: string): void {
    const trimmed = url.trim().replace(/\/+$/, '');
    if (trimmed) {
      const normalized = trimmed.endsWith('/api/v1') ? trimmed : `${trimmed}/api/v1`;
      localStorage.setItem(AuthService.API_URL_KEY, normalized);
    } else {
      localStorage.removeItem(AuthService.API_URL_KEY);
    }
  }

  async signIn(email: string, password: string): Promise<void> {
    const clientId = this.getClientId();
    if (!clientId) {
      throw new Error('Configura tu Cognito App Client ID antes de iniciar sesión.');
    }

    const result = await this.callCognito('InitiateAuth', {
      AuthFlow: 'USER_PASSWORD_AUTH',
      ClientId: clientId,
      AuthParameters: {
        USERNAME: email.trim(),
        PASSWORD: password,
      },
    });

    const authResult = result?.AuthenticationResult;
    if (!authResult?.AccessToken) {
      throw new Error('Cognito no devolvió un token de acceso válido.');
    }

    sessionStorage.setItem(AuthService.TOKEN_KEY, authResult.AccessToken);
    if (authResult.IdToken) {
      sessionStorage.setItem(AuthService.ID_TOKEN_KEY, authResult.IdToken);
    }

    this.accessTokenSignal.set(authResult.AccessToken);
    this.userSignal.set(this.parseUserFromIdToken(authResult.IdToken, email));
  }

  async signUp(email: string, password: string, tenantId: string): Promise<void> {
    const clientId = this.getClientId();
    if (!clientId) {
      throw new Error('Configura tu Cognito App Client ID antes de registrarte.');
    }

    await this.callCognito('SignUp', {
      ClientId: clientId,
      Username: email.trim(),
      Password: password,
      UserAttributes: [
        { Name: 'email', Value: email.trim() },
        { Name: 'custom:tenant_id', Value: tenantId.trim() || 'empresa-1' },
      ],
    });
  }

  async confirmSignUp(email: string, code: string): Promise<void> {
    const clientId = this.getClientId();
    await this.callCognito('ConfirmSignUp', {
      ClientId: clientId,
      Username: email.trim(),
      ConfirmationCode: code.trim(),
    });
  }

  signOut(): void {
    sessionStorage.removeItem(AuthService.TOKEN_KEY);
    sessionStorage.removeItem(AuthService.ID_TOKEN_KEY);
    this.accessTokenSignal.set(null);
    this.userSignal.set(null);
  }

  private async callCognito(action: string, payload: Record<string, unknown>): Promise<any> {
    const endpoint = `https://cognito-idp.${environment.cognitoRegion}.amazonaws.com/`;
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-amz-json-1.1',
        'X-Amz-Target': `AWSCognitoIdentityProviderService.${action}`,
      },
      body: JSON.stringify(payload),
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(data?.message || data?.__type || `Error de Cognito (HTTP ${response.status})`);
    }
    return data;
  }

  private restoreUser(): AuthUser | null {
    const idToken = sessionStorage.getItem(AuthService.ID_TOKEN_KEY);
    if (!idToken) {
      return null;
    }
    return this.parseUserFromIdToken(idToken, '');
  }

  private parseUserFromIdToken(idToken: string | undefined, fallbackEmail: string): AuthUser {
    if (!idToken) {
      return { email: fallbackEmail };
    }
    try {
      const base64Url = idToken.split('.')[1];
      const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
      const jsonPayload = decodeURIComponent(
        atob(base64)
          .split('')
          .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
          .join('')
      );
      const claims = JSON.parse(jsonPayload);
      return {
        email: claims['email'] || fallbackEmail,
        tenantId: claims['custom:tenant_id'] || undefined,
      };
    } catch {
      return { email: fallbackEmail };
    }
  }
}
