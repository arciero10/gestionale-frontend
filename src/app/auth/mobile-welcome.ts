import { Component, EventEmitter, Input, OnDestroy, OnInit, Output, inject, isDevMode } from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { accessTrace } from './access-trace';

@Component({
  selector: 'app-mobile-welcome',
  standalone: true,
  templateUrl: './mobile-welcome.html',
  styleUrl: './mobile-welcome.scss'
})
export class MobileWelcome implements OnInit, OnDestroy {
  protected readonly developerDiagnostics = isDevMode();
  protected accessDiagnostics(): string { return accessTrace.reports(); }
  @Input() pendingInvitation = false;
  @Input() busy = false;
  @Input() feedback: string | null = null;
  @Output() readonly access = new EventEmitter<void>();
  private readonly document = inject(DOCUMENT);
  private viewport: HTMLMetaElement | null = null;
  private originalViewport: string | null = null;

  ngOnInit(): void {
    // This component exists only on native: leave browser viewport settings intact.
    this.viewport = this.document.querySelector('meta[name="viewport"]');
    this.originalViewport = this.viewport?.getAttribute('content') ?? null;
    if (this.viewport && !this.originalViewport?.includes('viewport-fit='))
      this.viewport.setAttribute('content', `${this.originalViewport ?? 'width=device-width, initial-scale=1.0'}, viewport-fit=cover`);
  }

  ngOnDestroy(): void {
    if (this.viewport && this.originalViewport !== null)
      this.viewport.setAttribute('content', this.originalViewport);
  }
}
