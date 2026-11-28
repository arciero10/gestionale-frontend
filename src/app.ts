import { Component, DestroyRef, Injector, effect, inject, isDevMode, signal } from '@angular/core';
import { MobileLogo, MobileLogoSequence } from './app/auth/mobile-logo';
import { NavigationEnd, Router, RouterLink, RouterOutlet } from '@angular/router';
import { AccountInfo, AuthenticationResult } from '@azure/msal-browser';
import { MsalService } from '@azure/msal-angular';
import { AuthService } from './app/auth/auth.service';
import { CurrentUserService } from './app/auth/current-user.service';
import { hasVerifiedGlobalAdmin } from './app/auth/platform-role';
import { MobileAuthService } from './app/auth/mobile-auth.service';
import { MobileWelcome } from './app/auth/mobile-welcome';
import { NativeAuthPanel } from './app/auth/native-auth-panel';
import { accessTrace } from './app/auth/access-trace';
import { InvitationDeepLinkService } from './app/auth/invitation-deep-link.service';
import { pendingInvitationRoute, clearSessionPreservingInvitation } from './app/auth/onboarding-invitation';
import { getApiConfiguration } from './app/auth/api-config';
import { MSAL_AUTHORITY } from './app.config';
import { hasSelectedCommunity } from './app/features/gestionaleCN/data/community-selection.storage';
import { getAppUserStatus, hasAppUserProfile } from './app/features/gestionaleCN/data/app-user-profile.storage';
import { filter, firstValueFrom, timeout } from 'rxjs';

const DASHBOARD_URL = '/gestionale-cn/dashboard';
const ONBOARDING_URL = '/gestionale-cn/onboarding-comunita';
const GLOBAL_ADMIN_DASHBOARD_URL = '/gestionale-cn/admin/dashboard';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, MobileWelcome, NativeAuthPanel, MobileLogo],
  template: `
    @if (showNativeLoading()) {
      <app-mobile-logo [animate]="logo.visible()" [waiting]="!logo.visible()"></app-mobile-logo>
    }
    @else if (showLoading()) {
      <main class="auth-loading-page">
        <section class="auth-loading-card">
          <h2>Accesso in corso...</h2>
          <p>Stiamo verificando il tuo accesso. Attendi un istante.</p>
        </section>
      </main>
    }

    @else if (showAuthError()) {
      <main class="auth-loading-page">
        <section class="auth-loading-card error">
          <h2>Accesso non completato</h2>
          <p>{{ authErrorMessage() || 'Impossibile verificare il profilo. Riprova.' }}</p>
          @if (mobileAuth.native && mobileAuth.diagnostic(); as diagnostic) {
            <p>Codice assistenza: {{ diagnostic.reference }}</p>
          }
          <button type="button" class="auth-retry-button" (click)="retryLogin()">Riprova accesso</button>
          @if (mobileAuth.native && developerDiagnostics) {
            <details><summary>Diagnostica accesso</summary><pre style="white-space:pre-wrap;overflow-wrap:anywhere;text-align:left;font-size:12px;max-height:35vh;overflow:auto">{{ accessDiagnostics() }}</pre></details>
          }
        </section>
      </main>
    }

    @else if (showLogin()) {
      @if (isNativeWelcome()) {
        @if (mobileAuth.requestedFlow()) {
          <app-native-auth-panel [flow]="mobileAuth.requestedFlow() ?? 'signin'" [invitationLogin]="mobileAuth.requestedFlow() === 'signin' || !!invitationLinks.pendingId()" (authenticated)="completeNativeLogin()" (closed)="closeNativeLogin()"></app-native-auth-panel>
        } @else {
          <app-mobile-welcome [pendingInvitation]="!!invitationLinks.pendingId()" [busy]="mobileAuth.accessing()" [feedback]="mobileAuth.error() ? mobileAuth.error() + (mobileAuth.diagnostic() ? ' Codice assistenza: ' + mobileAuth.diagnostic()?.reference : '') : null" (access)="login()"></app-mobile-welcome>
        }
      } @else {
      <main class="login-page">
        <section class="login-shell">
          <div class="login-copy">
            <h1 class="brand-neocat">Gestionale per le comunità<br />del Cammino Neocatecumenale</h1>
          </div>

          <div class="login-card">
            <p class="login-choice-title">Accedi o registrati</p>
            <button type="button" class="login-button primary" (click)="login()">Accedi</button>
            <button type="button" class="login-button secondary" (click)="register()">Registrati</button>
            <a routerLink="/demo" class="demo-link">Guarda la demo</a>
            <a routerLink="/faq" class="demo-link secondary-link">FAQ</a>
          </div>
        </section>

        <footer class="app-footer login-footer">
          <span>© All rights reserved. Progettato da PANTELEIA - Associazione Promozione Sociale. CF: 96647400587</span>
          <span>Iscrizione RUNTS: Rep. n. 165890 – Det. n. G03684 del 19/03/2026</span>
        </footer>
      </main>
      }
    }

    @else if (canRenderRoute()) {
      <router-outlet></router-outlet>
    }
  `,
  styles: [
    `
      .auth-loading-page {
        min-height: 100vh;
        display: grid;
        place-items: center;
        padding: 24px;
        background: #f8fafc;
        font-family: Inter, system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
      }

      .auth-loading-card {
        width: min(420px, 100%);
        border-radius: 20px;
        border: 1px solid #e5e7eb;
        background: #ffffff;
        padding: 28px;
        text-align: center;
        box-shadow: 0 18px 42px rgba(15, 23, 42, .12);
      }

      .auth-loading-card h2 {
        margin: 0;
        color: #0f2440;
        font-size: 24px;
      }

      .auth-loading-card p {
        margin: .75rem 0 0;
        color: #64748b;
        line-height: 1.45;
      }

      .auth-loading-card.error {
        border-color: #fecaca;
      }

      .auth-retry-button {
        min-height: 42px;
        margin-top: 1rem;
        padding: .7rem 1rem;
        border: 0;
        border-radius: 12px;
        background: #15365c;
        color: #fff;
        font-weight: 800;
        cursor: pointer;
      }

      .login-page {
        position: relative;
        isolation: isolate;
        min-height: 100vh;
        display: flex;
        flex-direction: column;
        align-items: flex-start;
        justify-content: center;
        padding: 12vh 24px 32px;
        overflow: hidden;
        background-image: url('/assets/images/login-bg.jpg');
        background-size: cover;
        background-position: 50% 42%;
        background-repeat: no-repeat;
        font-family: Inter, system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
      }

      .login-page::before {
        content: '';
        position: absolute;
        inset: 0;
        z-index: 0;
        pointer-events: none;
        background: linear-gradient(180deg, rgba(5, 15, 31, .42), rgba(15, 23, 42, .22) 44%, rgba(15, 23, 42, .14));
      }

      .login-shell {
        min-height: calc(100vh - 120px);
        align-content: center;
        justify-content: center;
        position: relative;
        z-index: 2;
        width: 100%;
        max-width: 760px;
        display: grid;
        gap: 1rem;
        justify-items: center;
        margin: 0 auto;
        pointer-events: auto;
      }

      .login-copy {
        position: absolute;
        top: -2.4rem;
        left: 50%;
        transform: translateX(-50%);
        width: min(92vw, 860px);
        max-width: 860px;
        color: white;
        text-shadow: 0 2px 16px rgba(0, 0, 0, .35);
        text-align: center;
        z-index: 5;
        pointer-events: none;
      }

      .login-copy h1 {
        font-size: clamp(34px, 4.4vw, 58px);
        line-height: 1.08;
        margin: 0;
        font-weight: 800;
      }

      .login-card {
        position: relative;
        z-index: 3;
        width: 300px;
        max-width: 100%;
        background: rgba(255, 255, 255, .1);
        backdrop-filter: blur(4px);
        -webkit-backdrop-filter: blur(4px);
        border-radius: 24px;
        padding: 20px;
        box-shadow: 0 18px 42px rgba(0, 0, 0, .16);
        border: 1px solid rgba(255, 255, 255, .42);
        display: flex;
        flex-direction: column;
        align-items: center;
        text-align: center;
        pointer-events: auto;
        gap: 1.25rem;
      }

      .login-choice-title {
        margin: 0 0 .25rem;
        color: #fff;
        font-weight: 900;
        font-size: 1rem;
        text-shadow: 0 1px 10px rgba(0, 0, 0, .28);
      }

      .login-button + .login-button {
        margin-top: .35rem;
      }

      .login-card-head {
        margin-bottom: 16px;
      }

      .login-card h2 {
        margin: 0;
        font-size: 24px;
        color: #ffffff;
        text-shadow: 0 1px 12px rgba(0, 0, 0, .28);
      }

      .login-card-head p,
      .auth-choice p {
        margin: .55rem 0 0;
        color: rgba(255, 255, 255, .86);
        line-height: 1.45;
        font-size: .92rem;
        text-shadow: 0 1px 10px rgba(0, 0, 0, .24);
      }

      .auth-choice {
        width: 100%;
        display: grid;
        gap: .8rem;
        padding: 1rem 0;
        border-top: 1px solid rgba(255, 255, 255, .2);
      }

      .auth-choice span {
        display: block;
        color: #fff;
        font-weight: 850;
        font-size: .98rem;
        text-shadow: 0 1px 10px rgba(0, 0, 0, .24);
      }

      .login-button {
        position: relative;
        z-index: 4;
        appearance: none;
        -webkit-appearance: none;
        width: 200px;
        max-width: 100%;
        min-height: 40px;
        padding: 12px 16px;
        background: #15365c;
        color: white;
        border: none;
        border-radius: 14px;
        font-size: 16px;
        font-weight: 700;
        cursor: pointer;
        pointer-events: auto;
        touch-action: manipulation;
        box-shadow: 0 10px 20px rgba(23, 55, 94, .18);
        transition: background .18s ease, transform .18s ease, box-shadow .18s ease;
      }

      .login-button:hover {
        background: #1e4a79;
        transform: translateY(-1px);
        box-shadow: 0 14px 24px rgba(23, 55, 94, .24);
      }

      .login-button.secondary {
        background: rgba(255, 255, 255, .88);
        color: #15365c;
      }

      .login-button.secondary:hover {
        background: #fff;
      }

      .demo-link {
        position: relative;
        z-index: 4;
        margin-top: 1rem;
        color: rgba(255, 255, 255, .88);
        font-size: .92rem;
        text-decoration: none;
        border-bottom: 1px solid rgba(255, 255, 255, .42);
        pointer-events: auto;
      }

      .demo-link:hover {
        color: #fff;
        border-bottom-color: #fff;
      }

      .secondary-link {
        margin-top: .55rem;
        font-size: .85rem;
      }

      .app-footer {
        position: relative;
        z-index: 2;
        display: flex;
        flex-wrap: wrap;
        justify-content: center;
        gap: .35rem 1rem;
        width: 100%;
        text-align: center;
        font-size: .75rem;
        line-height: 1.45;
      }

      .login-footer {
        width: fit-content;
        max-width: calc(100% - 2rem);
        margin-left: auto;
        margin-right: auto;
        padding: .55rem 1rem;
        border-radius: 999px;
        background: rgba(0, 0, 0, .45);
        margin-top: auto;
        color: #fff;
        text-shadow: 0 1px 8px rgba(0, 0, 0, .24);
        backdrop-filter: blur(4px);
        -webkit-backdrop-filter: blur(4px);
      }

      @media (max-width: 900px) {
        .login-page {
          padding: 9vh 18px 24px;
          background-position: 50% 18%;
        }

        .login-page::before {
          background: linear-gradient(180deg, rgba(5, 15, 31, .48), rgba(15, 23, 42, .24));
        }

        .login-shell {
          gap: 1rem;
        }

        .login-copy {
          top: -1.4rem;
          width: min(94vw, 640px);
          transform: translateX(-50%);
          margin-bottom: 0;
        }

        .login-copy h1 {
          font-size: clamp(28px, 8.5vw, 42px);
          line-height: 1.08;
        }

        .login-card {
          width: 320px;
          max-width: 100%;
          padding: 16px;
          border-radius: 20px;
        }

        .login-card h2 {
          font-size: 22px;
        }
      }
    `
  ]
})
export class App {
  protected accessDiagnostics(): string { return accessTrace.reports(); }
  protected readonly title = signal('Gestionale Comunità');
  private readonly router = inject(Router);
  private readonly authService = inject(AuthService);
  private readonly currentUser = inject(CurrentUserService);
  private readonly injector = inject(Injector);
  protected readonly mobileAuth = inject(MobileAuthService);
  protected readonly invitationLinks = inject(InvitationDeepLinkService);
  protected readonly logo = new MobileLogoSequence();
  protected readonly developerDiagnostics = isDevMode();
  private readonly nativeRestoring = signal(false);
  private animatedSession: string | null = null;
  private get msalService(): MsalService { return this.injector.get(MsalService); }
  private readonly currentPath = signal(window.location.pathname);
  private readonly authenticated = signal(false);
  private readonly msalReady = signal(false);
  private readonly forceShowOutlet = signal(false);
  protected readonly authErrorMessage = signal<string | null>(null);
  private readonly startedFromAuthCallback = this.isAuthCallbackUrl();
  private msalInitPromise: Promise<void> | null = null;
  private redirectResultPromise: Promise<AuthenticationResult | null> | null = null;
  private postLoginRouteResolved = false;

  constructor() {
    inject(DestroyRef).onDestroy(() => this.logo.cancel());
    void this.invitationLinks.initialize().catch(()=>{ /* Normal login remains usable. */ });
    if (this.mobileAuth.native) {
      this.nativeRestoring.set(true);
      void this.logo.play();
      this.msalReady.set(true);
      void this.mobileAuth.initialize().then(() => {
        if (this.mobileAuth.signedIn()) void this.completeNativeLogin();
      }).catch(() => { this.logo.cancel(); /* Welcome remains available for retry. */ })
        .finally(() => this.nativeRestoring.set(false));
      if (this.isInternalRoute()) void this.router.navigateByUrl('/', { replaceUrl: true });
      let lastLockGeneration = 0;
      let wasSignedIn = false;
      effect(() => {
        const signedIn = this.mobileAuth.signedIn();
        if (wasSignedIn && !signedIn) this.logo.cancel();
        wasSignedIn = signedIn;
        const lock = this.mobileAuth.lockGeneration();
        if (lock !== lastLockGeneration) {
          this.logo.cancel();
          lastLockGeneration = lock;
          this.authenticated.set(false); this.forceShowOutlet.set(false);
          this.currentUser.reset(); this.authErrorMessage.set(null); this.msalReady.set(true);
          void this.router.navigateByUrl('/', { replaceUrl: true });
          return;
        }
        if (!this.mobileAuth.signedIn() && this.authenticated()) {
          this.logo.cancel();
          this.authenticated.set(false);
          this.forceShowOutlet.set(false);
          this.currentUser.reset();
          this.authErrorMessage.set(this.mobileAuth.error());
          void this.router.navigateByUrl('/', { replaceUrl: true });
        }
      });
    } else {
      this.clearInvalidLegacyToken();
      void this.initMsalSafe();
    }

    this.router.events.pipe(filter((event) => event instanceof NavigationEnd)).subscribe((event) => {
      this.currentPath.set(event.urlAfterRedirects.split('?')[0].split('#')[0]);
    });
  }

  private async initMsalSafe(): Promise<void> {
    try {
      await this.ensureMsalInitialized();
      await this.handleMicrosoftRedirect();
    } catch (error) {
      console.error('[AUTH] MSAL initialization failed');
      this.clearAuthState();
      this.authenticated.set(false);
      this.authErrorMessage.set('Non e stato possibile completare l\'inizializzazione dell\'accesso. Puoi riprovare.');
    } finally {
      this.msalReady.set(true);
    }
  }

  private async handleMicrosoftRedirect(): Promise<void> {
    try {
      const result = await this.readRedirectResult();

      console.log('[AUTH] redirect handled', result ? 'with result' : 'without result');

      if (result?.account) {
        this.msalService.instance.setActiveAccount(result.account);
        console.log('[AUTH] active account set');

        if (result.idToken && this.isValidToken(result.idToken)) {
          localStorage.setItem('id_token', result.idToken);
          this.authService.refreshState();
        }
      }

      const routed = await this.resolveRouteFromMsalAccount('redirect');

      if (routed) {
        return;
      }
    } catch (error) {
      console.error('[AUTH] redirect/profile completion failed');
      this.authenticated.set(false);
      this.authErrorMessage.set('Impossibile completare la verifica dell’accesso o del profilo. Controlla la connessione e riprova.');
    }
  }

  isLoggedIn(): boolean {
    if (this.mobileAuth.native) return this.mobileAuth.signedIn();
    if (!this.msalReady()) {
      return false;
    }

    const account = this.msalService.instance.getActiveAccount() ?? this.msalService.instance.getAllAccounts()[0];

    if (account) {
      this.msalService.instance.setActiveAccount(account);
      return true;
    }

    return false;
  }

  isNativeWelcome(): boolean { return this.mobileAuth.native; }

  private hasValidLocalToken(): boolean {
    const token = localStorage.getItem('id_token');

    if (this.isValidToken(token)) {
      return true;
    }

    if (token) {
      this.clearAuthState();
    }

    return false;
  }

  isPublicRoute(): boolean {
    const path = this.currentPath();

    return (
      path === '/demo' ||
      path.startsWith('/demo/') ||
      path === '/faq' ||
      path === '/privacy' ||
      path.startsWith('/invite/') ||
      path === '/completa-profilo' ||
      path === '/registrazione-fratello' ||
      path === '/admin-strutture-test' ||
      path.startsWith('/completa-anagrafica/') ||
      path === '/area-strutture' ||
      path.startsWith('/area-strutture/')
    );
  }

  isInternalRoute(): boolean {
    const path = this.currentPath();
    return path === '/mobile' || path.startsWith('/mobile/') || path === '/gestionale-cn' || path.startsWith('/gestionale-cn/') || path === '/profile' || path.startsWith('/profile/');
  }

  showLoading(): boolean {
    if (this.isPublicRoute() && !(this.mobileAuth.native && this.mobileAuth.requestedFlow())) return false;
    return !this.msalReady() || (this.authenticated() && this.currentUser.state() === 'loading');
  }

  showNativeLoading(): boolean {
    return this.mobileAuth.native && !this.showAuthError() &&
      (this.logo.visible() || this.nativeRestoring() || this.showLoading());
  }

  showLogin(): boolean {
    if (!this.msalReady()) {
      return false;
    }

    if (this.authErrorMessage()) {
      return false;
    }

    // A cold-start invitation can finish routing after the user starts native login.
    if (this.mobileAuth.native && this.mobileAuth.requestedFlow() && !this.mobileAuth.signedIn()) return true;

    if (this.currentPath() === '/') {
      return !this.authenticated() || (this.mobileAuth.native && !this.mobileAuth.signedIn());
    }

    return (!this.authenticated() || (this.mobileAuth.native && !this.mobileAuth.signedIn())) && !this.isPublicRoute();
  }

  showAuthError(): boolean {
    return (!this.isPublicRoute() || (this.mobileAuth.native && !!this.mobileAuth.requestedFlow())) && (Boolean(this.authErrorMessage()) || this.currentUser.state() === 'error');
  }

  canRenderRoute(): boolean {
    if (this.showLoading() || this.showAuthError() || this.showLogin()) return false;
    if (this.isPublicRoute()) return true;
    return this.authenticated() && (!this.mobileAuth.native || this.mobileAuth.signedIn()) && (!getApiConfiguration().apiScope ||
      (this.currentUser.state() === 'ready' && this.currentUser.context()?.authenticated === true));
  }

  login(): void {
    this.startMicrosoftAuth('login');
  }

  register(): void {
    this.startMicrosoftAuth('register');
  }

  retryLogin(): void {
    this.authErrorMessage.set(null);
    if (this.mobileAuth.native && this.mobileAuth.signedIn()) { accessTrace.start(); void this.completeNativeLogin(); return; }
    this.login();
  }

  private startMicrosoftAuth(intent: 'login' | 'register'): void {
    if (this.mobileAuth.native) {
      if (intent === 'register') this.mobileAuth.requestLogin('signup');
      else void this.mobileAuth.accessFromWelcome().then(unlocked => { if (unlocked) void this.completeNativeLogin(); });
      return;
    }
    console.log(`[LOGIN] click ${intent === 'register' ? 'Registrati' : 'Accedi'}`);
    console.log('[LOGIN] redirectUri', window.location.origin);
    console.log('[LOGIN] authority', MSAL_AUTHORITY);

    this.clearAuthState();
    this.authErrorMessage.set(null);
    sessionStorage.setItem('eventiComunità.authIntent', intent);

    this.ensureMsalInitialized()
      .then(() => {
        this.msalReady.set(true);
        console.log('[LOGIN] avvio loginRedirect MSAL');

        this.msalService.loginRedirect({
          scopes: ['openid', 'profile', 'email']
        }).subscribe({
          error: (error) => {
            console.error('[LOGIN] errore loginRedirect', error);
          }
        });
      })
      .catch((error) => {
        console.error('[LOGIN INIT ERROR]', error);
      });
  }

  logout(): void {
    if (this.mobileAuth.native) { this.authService.logout(); return; }
    this.clearAuthState();

    this.msalService.initialize().subscribe({
      next: () => this.msalService.logoutRedirect(),
      error: (error) => console.error('[LOGOUT INIT ERROR]', error)
    });
  }

  private clearInvalidLegacyToken(): void {
    const token = localStorage.getItem('id_token');

    if (token && !this.isValidToken(token)) {
      this.clearAuthState();
    }
  }

  protected closeNativeLogin(): void { this.mobileAuth.requestedFlow.set(null); }

  protected async completeNativeLogin(): Promise<void> {
    const sessionKey = this.mobileAuth.sessionKey;
    const interactive = !!this.mobileAuth.requestedFlow();
    this.authErrorMessage.set(null);
    this.forceShowOutlet.set(false);
    this.msalReady.set(false);
    try {
      await this.authService.loginNative();
      if (sessionKey !== this.mobileAuth.sessionKey) return;
      if (interactive && this.animatedSession !== sessionKey) {
        this.animatedSession = sessionKey;
        await this.logo.play();
        if (sessionKey !== this.mobileAuth.sessionKey || !this.mobileAuth.signedIn()) return;
      }
      this.authenticated.set(true);
      this.forceShowOutlet.set(true);
      this.mobileAuth.requestedFlow.set(null);
    } catch (error) {
      this.logo.cancel();
      if (sessionKey !== this.mobileAuth.sessionKey) return;
      this.authenticated.set(false);
      if (['AUTH_TOKEN_INTERACTION_REQUIRED', 'AUTH_TOKEN_EXPIRED', 'SESSION_EXPIRED'].includes(this.mobileAuth.diagnostic()?.code ?? '')) {
        try {
          await this.mobileAuth.logout(true);
          this.mobileAuth.requestLogin();
          this.authErrorMessage.set(null);
        } catch {
          this.authErrorMessage.set('Disconnessione non completata. Riprova. Codice assistenza: NATIVE-logout-CACHE_CLEAR_FAILED');
        } finally { this.msalReady.set(true); }
        return;
      }
      this.authErrorMessage.set(this.mobileAuth.error() ?? (error instanceof Error ? error.message : 'Accesso non completato. Riprova.'));
    } finally { if (sessionKey === this.mobileAuth.sessionKey) this.msalReady.set(true); }
  }

  private clearAuthState(): void {
    this.currentUser.reset();
    localStorage.removeItem('id_token');
    clearSessionPreservingInvitation();
    this.authService.refreshState();
    this.authenticated.set(false);
  }

  private async resolvePostLoginRoute(): Promise<void> {
    const account = this.msalService.instance.getActiveAccount();
    if (account) await this.currentUser.load(account.homeAccountId);
    if (getApiConfiguration().apiScope && this.currentUser.state() !== 'ready') throw new Error('Profilo non disponibile.');
    const invitationRoute = pendingInvitationRoute();
    if (invitationRoute) {
      this.authenticated.set(true); this.msalReady.set(true); this.forceShowOutlet.set(true);
      this.authErrorMessage.set(null); this.postLoginRouteResolved = true;
      await this.router.navigateByUrl(invitationRoute, {replaceUrl:true}); return;
    }
    const browserPath = this.getBrowserPath();

    if (
      browserPath === '/admin-strutture-test' ||
      browserPath === '/gestionale-cn/strutture-admin-test'
    ) {
      console.log('[AUTH] hard preserve admin structures test route', browserPath);
      this.authenticated.set(true);
      this.msalReady.set(true);
      this.forceShowOutlet.set(true);
      this.authErrorMessage.set(null);
      this.postLoginRouteResolved = true;
      return;
    }

    const backendContext = this.currentUser.context();
    const apiConfigured = Boolean(getApiConfiguration().apiScope);
    const selected = apiConfigured ? backendContext?.linkedToCommunity === true : hasSelectedCommunity();
    const hasProfile = hasAppUserProfile();
    const userStatus = getAppUserStatus();
    const hasApplicationProfile = !apiConfigured && hasProfile && Boolean(userStatus);
    const isGlobalAdmin = this.isCurrentGlobalAdmin();
    const current = this.router.url.split('?')[0].split('#')[0];
    const isPublicOrTestRoute =
      current === '/admin-strutture-test' ||
      current === '/gestionale-cn/strutture-admin-test' ||
      current === '/demo' ||
      current.startsWith('/demo/') ||
      current === '/faq' ||
      current === '/privacy' ||
      current.startsWith('/invite/') ||
      current === '/completa-profilo' ||
      current === '/registrazione-fratello' ||
      current.startsWith('/completa-anagrafica/') ||
      current === '/area-strutture' ||
      current.startsWith('/area-strutture/');

    if (isPublicOrTestRoute) {
      console.log('[AUTH] preserving public/test route', current);
      this.authenticated.set(true);
      this.msalReady.set(true);
      this.forceShowOutlet.set(true);
      this.authErrorMessage.set(null);
      this.postLoginRouteResolved = true;
      return;
    }

    const isAdminRoute = current === '/gestionale-cn/admin' || current.startsWith('/gestionale-cn/admin/');
    const isSpecificInternalRoute =
      current.startsWith('/gestionale-cn/') &&
      current !== '/gestionale-cn' &&
      current !== '/gestionale-cn/' &&
      !this.startedFromAuthCallback;

    const targetRoute = isGlobalAdmin ? GLOBAL_ADMIN_DASHBOARD_URL : selected || hasApplicationProfile ? DASHBOARD_URL : ONBOARDING_URL;
    console.log('[AUTH] selected community?', selected);
    console.log('[AUTH] app_user_profile?', hasProfile);
    console.log('[AUTH] app_user_status?', userStatus ?? 'missing');
    console.log('[AUTH] global admin?', isGlobalAdmin);

    if (isAdminRoute && !isGlobalAdmin) {
      console.warn('[AUTH] admin route denied for non global admin', current);
      this.authenticated.set(true);
      this.msalReady.set(true);
      this.forceShowOutlet.set(true);
      this.authErrorMessage.set(null);
      this.postLoginRouteResolved = true;
      await this.router.navigateByUrl('/forbidden', { replaceUrl: true });
      return;
    }

    if (isSpecificInternalRoute) {
      console.log('[AUTH] preserving requested route', current);
      this.authenticated.set(true);
      this.msalReady.set(true);
      this.forceShowOutlet.set(true);
      this.authErrorMessage.set(null);
      this.postLoginRouteResolved = true;
      return;
    }

    console.log('[AUTH] navigating to', targetRoute === ONBOARDING_URL ? 'onboarding' : targetRoute);
    this.authenticated.set(true);
    this.msalReady.set(true);
    this.forceShowOutlet.set(true);
    this.authErrorMessage.set(null);

    try {
      const navigated = await this.router.navigateByUrl(targetRoute, { replaceUrl: true });
      this.authenticated.set(true);
      this.msalReady.set(true);
      this.forceShowOutlet.set(true);
      this.authErrorMessage.set(null);

      if (navigated) {
        this.postLoginRouteResolved = true;
        return;
      }

      console.error('[AUTH] post-login navigation returned false', targetRoute);

      if (targetRoute !== ONBOARDING_URL) {
        console.warn('[AUTH] dashboard navigation was not completed, fallback to onboarding', ONBOARDING_URL);
        const fallbackNavigated = await this.router.navigateByUrl(ONBOARDING_URL, { replaceUrl: true });
        this.authenticated.set(true);
        this.msalReady.set(true);
        this.forceShowOutlet.set(true);
        this.authErrorMessage.set(null);
        this.postLoginRouteResolved = fallbackNavigated;

        if (fallbackNavigated) {
          return;
        }
      }

      console.error('[AUTH] onboarding navigation was not completed, fallback to root');
      this.forceShowOutlet.set(false);
      this.authenticated.set(false);
      this.msalReady.set(true);
      await this.router.navigateByUrl('/', { replaceUrl: true });
    } catch (error) {
      console.warn('[AUTH] post-login navigation failed, fallback to onboarding', error);
      const fallbackNavigated = await this.router.navigateByUrl(ONBOARDING_URL, { replaceUrl: true });
      this.authenticated.set(true);
      this.msalReady.set(true);
      this.forceShowOutlet.set(true);
      this.authErrorMessage.set(null);
      this.postLoginRouteResolved = fallbackNavigated;

      if (!fallbackNavigated) {
        console.error('[AUTH] onboarding fallback failed, fallback to root');
        this.forceShowOutlet.set(false);
        this.authenticated.set(false);
        await this.router.navigateByUrl('/', { replaceUrl: true });
      }
    }
  }


  private async resolveRouteFromMsalAccount(source: 'redirect' | 'redirect-error' | 'watchdog'): Promise<boolean> {
    await this.ensureMsalInitialized();
    const result = await this.readRedirectResult();
    if (result?.account) this.msalService.instance.setActiveAccount(result.account);
    const activeAccount = this.getOrSetActiveAccount(source);

    if (!activeAccount) {
      this.clearAuthState();
      this.authenticated.set(false);
      this.msalReady.set(true);
      this.authErrorMessage.set(this.startedFromAuthCallback ? 'Microsoft non ha restituito una sessione valida. Riprova accesso.' : null);

      if (this.isPublicRoute()) {
        return false;
      }

      await this.router.navigateByUrl('/', { replaceUrl: true });
      return false;
    }

    this.authErrorMessage.set(null);
    this.authenticated.set(true);
    this.msalReady.set(true);
    const browserPath = this.getBrowserPath();

    if (
      browserPath === '/admin-strutture-test' ||
      browserPath === '/gestionale-cn/strutture-admin-test'
    ) {
      console.log('[AUTH] skip post-login redirect for admin structures test route', browserPath);
      this.forceShowOutlet.set(true);
      this.authErrorMessage.set(null);
      this.postLoginRouteResolved = true;
      return true;
    }

    await this.resolvePostLoginRoute();
    return true;
  }

  private getBrowserPath(): string {
    const pathname = window.location.pathname || this.router.url.split('?')[0].split('#')[0];
    return pathname.split('?')[0].split('#')[0];
  }

  private getOrSetActiveAccount(source: string): AccountInfo | null {
    const accounts = this.msalService.instance.getAllAccounts();
    console.log('[AUTH] accounts found', accounts.length, source);

    const activeAccount = this.msalService.instance.getActiveAccount();

    if (activeAccount) {
    console.log('[AUTH] active account set', source);
      return activeAccount;
    }

    if (accounts.length > 0) {
      this.msalService.instance.setActiveAccount(accounts[0]);
      console.log('[AUTH] active account set', source);
      return accounts[0];
    }

    return null;
  }

  private isCurrentGlobalAdmin(): boolean {
    return this.currentUser.state() === 'ready' && hasVerifiedGlobalAdmin(this.currentUser.context());
  }

  private readRedirectResult(): Promise<AuthenticationResult | null> {
    if (!this.redirectResultPromise) {
      const startedAt = performance.now();
      this.redirectResultPromise = firstValueFrom(this.msalService.handleRedirectObservable().pipe(timeout({ first: 15000 })))
        .then(result => {
          console.info('[AUTH timing] web redirect completed', { elapsedMs: Math.round(performance.now()-startedAt), account: !!result?.account });
          return result;
        });
    }
    return this.redirectResultPromise;
  }

  private ensureMsalInitialized(): Promise<void> {
    if (!this.msalInitPromise) {
      this.msalInitPromise = firstValueFrom(this.msalService.initialize()).then(() => undefined);
    }

    return this.msalInitPromise;
  }

  private isAuthCallbackUrl(): boolean {
    const search = window.location.search.toLowerCase();
    const hash = window.location.hash.toLowerCase();
    return search.includes('code=') || search.includes('state=') || search.includes('error=') || hash.includes('code=') || hash.includes('state=') || hash.includes('error=');
  }

  private isValidToken(token: string | null | undefined): token is string {
    if (!token || token.split('.').length < 3) {
      return false;
    }

    const payload = this.decodeToken(token);
    const hasIdentity = Boolean(payload.sub || payload.oid || payload.email || payload.emails?.length || payload.preferred_username || payload.name);
    const isExpired = typeof payload.exp === 'number' && payload.exp * 1000 <= Date.now();

    return hasIdentity && !isExpired;
  }

  private decodeToken(token: string): any {
    try {
      const base64Payload = token
        .split('.')[1]
        .replace(/-/g, '+')
        .replace(/_/g, '/');

      return JSON.parse(atob(base64Payload));
    } catch (error) {
      console.error('[TOKEN] errore decodifica:', error);
      return {};
    }
  }
}
