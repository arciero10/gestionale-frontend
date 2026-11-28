import { Component, signal } from '@angular/core';

// In-memory presentation only: never stores identity or authorization state.
export class MobileLogoSequence {
  readonly visible = signal(false);
  private pending: Promise<void> | null = null;
  private finish: (() => void) | null = null;

  play(reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches): Promise<void> {
    if (this.pending) return this.pending;
    this.visible.set(true);
    this.pending = new Promise<void>(resolve => {
      const timer = setTimeout(() => this.cancel(), reducedMotion ? 0 : 1800);
      this.finish = () => { clearTimeout(timer); resolve(); };
    });
    return this.pending;
  }

  cancel(): void {
    this.visible.set(false);
    const finish = this.finish;
    this.finish = null;
    this.pending = null;
    finish?.();
  }
}

@Component({
  selector: 'app-mobile-logo',
  standalone: true,
  template: `<main class="logo-stage" role="status" aria-label="Eventi di Comunità">
    <img src="layout/images/logo/logo-cn.svg" alt="Eventi di Comunità" width="240" height="240" />
  </main>`,
  styles: [`
    :host { display: block; }
    .logo-stage {
      box-sizing: border-box; min-height: 100vh; min-height: 100dvh;
      display: grid; place-items: center; overflow: hidden;
      padding: max(24px, env(safe-area-inset-top)) max(24px, env(safe-area-inset-right)) max(24px, env(safe-area-inset-bottom)) max(24px, env(safe-area-inset-left));
      background: var(--color-background);
    }
    img { width: min(240px, 66vw); height: auto; object-fit: contain;
      animation: mobile-logo-enter 1.8s ease-out both; }
    @keyframes mobile-logo-enter {
      from { transform: scale(.94); opacity: 0; }
      to { transform: scale(1.04); opacity: 1; }
    }
    @media (prefers-reduced-motion: reduce) {
      img { animation: none; transform: none; opacity: 1; }
    }
  `]
})
export class MobileLogo {}
