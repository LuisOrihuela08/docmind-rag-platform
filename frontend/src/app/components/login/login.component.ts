import { Component, EventEmitter, Output, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../core/services/auth.service';

type AuthMode = 'signin' | 'signup' | 'confirm';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="flex h-screen w-screen items-center justify-center bg-[#090d16] px-4 text-slate-100">
      <div class="w-full max-w-md rounded-2xl border border-slate-800/90 bg-[#0d1321] p-8 shadow-2xl">
        <!-- Brand -->
        <div class="mb-6 flex items-center gap-3">
          <div class="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600/20 text-indigo-400 ring-1 ring-indigo-500/30">
            <svg class="h-5 w-5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"/>
            </svg>
          </div>
          <div>
            <h1 class="text-lg font-semibold text-white">DocMind Enterprise RAG</h1>
            <p class="text-xs text-indigo-400">Autenticación Amazon Cognito (OAuth2 / JWT)</p>
          </div>
        </div>

        <!-- Tabs -->
        <div class="mb-6 grid grid-cols-2 gap-1 rounded-xl bg-slate-900/90 p-1 text-xs font-medium">
          <button
            type="button"
            (click)="setMode('signin')"
            [class]="mode() === 'signin'
              ? 'rounded-lg bg-indigo-600 py-2 text-white shadow'
              : 'rounded-lg py-2 text-slate-400 hover:text-slate-200'"
          >
            Iniciar sesión
          </button>
          <button
            type="button"
            (click)="setMode('signup')"
            [class]="mode() !== 'signin'
              ? 'rounded-lg bg-indigo-600 py-2 text-white shadow'
              : 'rounded-lg py-2 text-slate-400 hover:text-slate-200'"
          >
            Crear cuenta
          </button>
        </div>

        @if (errorMessage()) {
          <div class="mb-4 rounded-xl border border-rose-500/40 bg-rose-950/30 px-3.5 py-2.5 text-xs text-rose-200">
            {{ errorMessage() }}
          </div>
        }

        @if (successMessage()) {
          <div class="mb-4 rounded-xl border border-emerald-500/40 bg-emerald-950/30 px-3.5 py-2.5 text-xs text-emerald-200">
            {{ successMessage() }}
          </div>
        }

        <!-- Sign In Form -->
        @if (mode() === 'signin') {
          <form (ngSubmit)="onSignIn()" class="space-y-4">
            <div>
              <label class="mb-1.5 block text-xs font-medium text-slate-300">Correo electrónico</label>
              <input
                type="email"
                [(ngModel)]="email"
                name="email"
                required
                placeholder="usuario@empresa.com"
                class="w-full rounded-xl border border-slate-700/80 bg-slate-900 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label class="mb-1.5 block text-xs font-medium text-slate-300">Contraseña</label>
              <input
                type="password"
                [(ngModel)]="password"
                name="password"
                required
                placeholder="••••••••"
                class="w-full rounded-xl border border-slate-700/80 bg-slate-900 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>

            <button
              type="submit"
              [disabled]="isLoading()"
              class="w-full rounded-xl bg-indigo-600 py-2.5 text-sm font-medium text-white transition hover:bg-indigo-500 disabled:opacity-50"
            >
              {{ isLoading() ? 'Autenticando...' : 'Entrar a DocMind' }}
            </button>
          </form>
        }

        <!-- Sign Up Form -->
        @if (mode() === 'signup') {
          <form (ngSubmit)="onSignUp()" class="space-y-4">
            <div>
              <label class="mb-1.5 block text-xs font-medium text-slate-300">Correo electrónico</label>
              <input
                type="email"
                [(ngModel)]="email"
                name="email"
                required
                placeholder="usuario@empresa.com"
                class="w-full rounded-xl border border-slate-700/80 bg-slate-900 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label class="mb-1.5 block text-xs font-medium text-slate-300">Contraseña (mín. 8 caracteres, 1 mayúscula y 1 número)</label>
              <input
                type="password"
                [(ngModel)]="password"
                name="password"
                required
                placeholder="DocMind2026"
                class="w-full rounded-xl border border-slate-700/80 bg-slate-900 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label class="mb-1.5 block text-xs font-medium text-slate-300">Workspace / Tenant ID (custom:tenant_id)</label>
              <input
                type="text"
                [(ngModel)]="tenantId"
                name="tenantId"
                required
                placeholder="empresa-1"
                class="w-full rounded-xl border border-slate-700/80 bg-slate-900 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>

            <button
              type="submit"
              [disabled]="isLoading()"
              class="w-full rounded-xl bg-indigo-600 py-2.5 text-sm font-medium text-white transition hover:bg-indigo-500 disabled:opacity-50"
            >
              {{ isLoading() ? 'Registrando...' : 'Registrarse en Cognito' }}
            </button>
          </form>
        }

        <!-- Confirm Email Code Form -->
        @if (mode() === 'confirm') {
          <form (ngSubmit)="onConfirm()" class="space-y-4">
            <p class="text-xs text-slate-400">
              Ingresa el código de 6 dígitos enviado por Amazon Cognito a <span class="text-indigo-300">{{ email }}</span>.
            </p>
            <div>
              <label class="mb-1.5 block text-xs font-medium text-slate-300">Código de verificación</label>
              <input
                type="text"
                [(ngModel)]="confirmationCode"
                name="confirmationCode"
                required
                placeholder="123456"
                class="w-full rounded-xl border border-slate-700/80 bg-slate-900 px-3.5 py-2.5 text-center font-mono text-base tracking-widest text-white focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>
            <button
              type="submit"
              [disabled]="isLoading()"
              class="w-full rounded-xl bg-emerald-600 py-2.5 text-sm font-medium text-white transition hover:bg-emerald-500 disabled:opacity-50"
            >
              {{ isLoading() ? 'Verificando...' : 'Confirmar cuenta' }}
            </button>
          </form>
        }

        <!-- Optional AWS Connection Settings (useful after ephemeral Terraform deploys) -->
        <div class="mt-6 border-t border-slate-800/80 pt-4">
          <button
            type="button"
            (click)="showAdvanced.set(!showAdvanced())"
            class="text-[11px] text-slate-500 hover:text-slate-300"
          >
            {{ showAdvanced() ? '▾ Ocultar configuración AWS (Cognito / Backend URL)' : '▸ Configurar Cognito Client ID y Backend HTTPS URL' }}
          </button>
          @if (showAdvanced()) {
            <div class="mt-3 space-y-2.5">
              <div>
                <label class="mb-1 block text-[11px] text-slate-400">Cognito App Client ID</label>
                <input
                  type="text"
                  [(ngModel)]="clientIdOverride"
                  name="clientIdOverride"
                  placeholder="ej. 6g16jnvlhqdpjmsrf68shve741"
                  class="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 font-mono text-xs text-slate-200 focus:border-indigo-500 focus:outline-none"
                />
              </div>
              <div>
                <label class="mb-1 block text-[11px] text-slate-400">Backend HTTPS URL (CloudFront)</label>
                <input
                  type="text"
                  [(ngModel)]="apiUrlOverride"
                  name="apiUrlOverride"
                  placeholder="https://xxxx.cloudfront.net"
                  class="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 font-mono text-xs text-slate-200 focus:border-indigo-500 focus:outline-none"
                />
              </div>
              <button
                type="button"
                (click)="saveAwsConfig()"
                class="w-full rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700"
              >
                Guardar configuración AWS
              </button>
            </div>
          }
        </div>
      </div>
    </div>
  `,
})
export class LoginComponent {
  private readonly authService = inject(AuthService);

  @Output() authenticated = new EventEmitter<void>();

  readonly mode = signal<AuthMode>('signin');
  readonly isLoading = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly successMessage = signal<string | null>(null);
  readonly showAdvanced = signal(false);

  email = '';
  password = '';
  tenantId = 'empresa-1';
  confirmationCode = '';
  clientIdOverride = this.authService.getClientId();
  apiUrlOverride = this.authService.getApiBaseUrl();

  setMode(newMode: AuthMode): void {
    this.mode.set(newMode);
    this.errorMessage.set(null);
    this.successMessage.set(null);
  }

  saveAwsConfig(): void {
    this.authService.setClientId(this.clientIdOverride);
    this.authService.setApiBaseUrl(this.apiUrlOverride);
    this.successMessage.set('Configuración AWS guardada correctamente.');
  }

  async onSignIn(): Promise<void> {
    this.isLoading.set(true);
    this.errorMessage.set(null);
    try {
      await this.authService.signIn(this.email, this.password);
      this.authenticated.emit();
    } catch (err: unknown) {
      this.errorMessage.set(err instanceof Error ? err.message : 'Error al iniciar sesión.');
    } finally {
      this.isLoading.set(false);
    }
  }

  async onSignUp(): Promise<void> {
    this.isLoading.set(true);
    this.errorMessage.set(null);
    try {
      await this.authService.signUp(this.email, this.password, this.tenantId);
      this.successMessage.set('Cuenta creada. Revisa tu correo e ingresa el código de verificación.');
      this.mode.set('confirm');
    } catch (err: unknown) {
      this.errorMessage.set(err instanceof Error ? err.message : 'Error al registrar usuario.');
    } finally {
      this.isLoading.set(false);
    }
  }

  async onConfirm(): Promise<void> {
    this.isLoading.set(true);
    this.errorMessage.set(null);
    try {
      await this.authService.confirmSignUp(this.email, this.confirmationCode);
      this.successMessage.set('Cuenta confirmada. Ya puedes iniciar sesión.');
      this.mode.set('signin');
    } catch (err: unknown) {
      this.errorMessage.set(err instanceof Error ? err.message : 'Código inválido.');
    } finally {
      this.isLoading.set(false);
    }
  }
}
