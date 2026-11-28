import { Component, Input, signal } from '@angular/core';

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
  template: `<main class="logo-stage" role="status" [attr.aria-busy]="waiting" [attr.aria-label]="waiting ? 'Verifica della sessione' : 'Eventi di Comunità'">
    <img [class.animate]="animate" src="layout/images/logo/logo-cn.svg" alt="Eventi di Comunità" width="240" height="240" />
    @if (waiting) { <span class="progress" role="progressbar" aria-label="Verifica della sessione"></span> }
  </main>`,
  styles: [`
    :host { display: block; }
    .logo-stage {
      position: relative; box-sizing: border-box; min-height: 100vh; min-height: 100dvh;
      display: grid; place-items: center; overflow: hidden;
      padding: max(24px, env(safe-area-inset-top)) max(24px, env(safe-area-inset-right)) max(24px, env(safe-area-inset-bottom)) max(24px, env(safe-area-inset-left));
      background: var(--color-background);
    }
    img { width: min(240px, 66vw); height: auto; object-fit: contain; opacity: 1; transform: scale(1.04); }
    img.animate { animation: mobile-logo-enter 1.8s ease-out both; }
    .progress { position: absolute; bottom: calc(48px + env(safe-area-inset-bottom, 0px));
      width: 64px; height: 3px; background: var(--color-primary); animation: progress-pulse 1.2s ease-in-out infinite alternate; }
    @keyframes progress-pulse { from { opacity: .3; } to { opacity: 1; } }
    @keyframes mobile-logo-enter {
      from { transform: scale(.94); opacity: 0; }
      to { transform: scale(1.04); opacity: 1; }
    }
    @media (prefers-reduced-motion: reduce) {
      img.animate, .progress { animation: none; }
      img { transform: none; opacity: 1; }
    }
  `]
})
export class MobileLogo {
  @Input() animate = true;
  @Input() waiting = false;
}
