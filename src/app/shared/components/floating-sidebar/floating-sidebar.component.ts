import {
  Component,
  ElementRef,
  HostListener,
  OnInit,
  computed,
  contentChildren,
  effect,
  inject,
  input,
  output,
  signal
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { SidebarPanelDirective } from './sidebar-panel.directive';

@Component({
  selector: 'app-floating-sidebar',
  standalone: true,
  imports: [CommonModule, MatButtonModule, MatIconModule, MatTooltipModule],
  templateUrl: './floating-sidebar.component.html',
  styleUrl: './floating-sidebar.component.scss'
})
export class FloatingSidebarComponent implements OnInit {
  private elementRef = inject(ElementRef<HTMLElement>);

  /** All registered panels projected via <ng-template appSidebarPanel> */
  panels = contentChildren(SidebarPanelDirective);

  /** Default width in pixels when no saved width exists */
  defaultWidth = input<number>(760);

  /** Minimum resizable width in pixels */
  minWidth = input<number>(360);

  /** Maximum resizable width in pixels */
  maxWidth = input<number>(1400);

  /** LocalStorage key for persisting user's preferred sidebar width */
  storageKey = input<string>('zens_floating_sidebar_width');

  /** Emits whenever open/closed state changes */
  openChange = output<boolean>();

  /** Emits whenever the active panel ID changes */
  activePanelChange = output<string | null>();

  isOpen = signal<boolean>(false);
  selectedPanelId = signal<string | null>(null);
  width = signal<number>(760);
  isResizing = signal<boolean>(false);

  activePanel = computed(() => {
    const id = this.selectedPanelId();
    const list = this.panels();
    if (!list.length) return null;
    return list.find(p => p.id() === id) ?? list[0];
  });

  constructor() {
    // Ensure a valid default selectedPanelId once panels are available
    effect(() => {
      const list = this.panels();
      const current = this.selectedPanelId();
      if (list.length > 0 && (!current || !list.some(p => p.id() === current))) {
        this.selectedPanelId.set(list[0].id());
      }
    });
  }

  ngOnInit(): void {
    this.width.set(this.resolveInitialWidth());
  }

  /**
   * Open the sidebar, optionally switching to a specific panel ID.
   */
  open(panelId?: string): void {
    if (panelId) {
      this.selectedPanelId.set(panelId);
      this.activePanelChange.emit(panelId);
    } else if (!this.selectedPanelId() && this.panels().length > 0) {
      const firstId = this.panels()[0].id();
      this.selectedPanelId.set(firstId);
      this.activePanelChange.emit(firstId);
    }

    if (!this.isOpen()) {
      this.isOpen.set(true);
      this.openChange.emit(true);
    }
  }

  /**
   * Collapse the sidebar.
   */
  close(): void {
    if (this.isOpen()) {
      this.isOpen.set(false);
      this.openChange.emit(false);
    }
  }

  /**
   * Toggle a tag:
   * - If closed, opens the sidebar with that panel.
   * - If open on the same panel, closes the sidebar.
   * - If open on another panel, switches to that panel.
   */
  toggle(panelId: string): void {
    if (this.isOpen() && this.selectedPanelId() === panelId) {
      this.close();
    } else {
      this.open(panelId);
    }
  }

  onResizeStart(event: PointerEvent): void {
    if (!this.isOpen()) return;
    event.preventDefault();
    event.stopPropagation();
    this.isResizing.set(true);
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';
  }

  @HostListener('window:pointermove', ['$event'])
  onPointerMove(event: PointerEvent): void {
    if (!this.isResizing()) return;
    const clamped = this.clampWidth(event.clientX);
    this.width.set(clamped);
  }

  @HostListener('window:pointerup')
  @HostListener('window:pointercancel')
  onPointerUp(): void {
    if (!this.isResizing()) return;
    this.isResizing.set(false);
    document.body.style.cursor = '';
    document.body.style.userSelect = '';
    this.saveWidth(this.width());
  }

  @HostListener('window:resize')
  onWindowResize(): void {
    this.width.set(this.clampWidth(this.width()));
  }

  @HostListener('document:pointerdown', ['$event'])
  onDocumentPointerDown(event: PointerEvent): void {
    if (!this.isOpen() || this.isResizing()) return;
    const target = event.target as HTMLElement | null;
    if (!target) return;

    // Ignore clicks inside the sidebar itself (panel, resize handle, or right-edge tags)
    if (this.elementRef.nativeElement.contains(target)) {
      return;
    }

    // Ignore clicks inside Angular Material overlays (dialogs, select dropdowns, menus, snackbars)
    if (target.closest('.cdk-overlay-container')) {
      return;
    }

    this.close();
  }

  @HostListener('window:keydown.escape')
  onEscapeKey(): void {
    if (!this.isOpen()) return;
    // Do not close the sidebar if an Angular Material dialog is currently open on top
    if (document.querySelector('.cdk-overlay-pane .mat-mdc-dialog-container')) {
      return;
    }
    this.close();
  }

  private resolveInitialWidth(): number {
    try {
      const saved = localStorage.getItem(this.storageKey());
      if (saved) {
        const parsed = Number(saved);
        if (!Number.isNaN(parsed) && parsed > 0) {
          return this.clampWidth(parsed);
        }
      }
    } catch {
      // Ignore storage access issues
    }
    return this.clampWidth(this.defaultWidth());
  }

  private saveWidth(val: number): void {
    try {
      localStorage.setItem(this.storageKey(), String(Math.round(val)));
    } catch {
      // Ignore storage access issues
    }
  }

  private clampWidth(candidate: number): number {
    const viewportCap = Math.max(this.minWidth(), window.innerWidth - 48);
    const effectiveMax = Math.min(this.maxWidth(), viewportCap);
    const effectiveMin = Math.min(this.minWidth(), effectiveMax);
    return Math.min(Math.max(candidate, effectiveMin), effectiveMax);
  }
}
