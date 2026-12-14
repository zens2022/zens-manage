import { Directive, TemplateRef, inject, input } from '@angular/core';

@Directive({
  selector: 'ng-template[appSidebarPanel]',
  standalone: true
})
export class SidebarPanelDirective {
  public readonly templateRef = inject(TemplateRef<unknown>);

  /** Unique identifier for this sidebar tab/panel */
  id = input.required<string>();

  /** Display text shown on the sidebar right-edge tag and panel header */
  label = input.required<string>();

  /** Optional subtitle shown underneath the panel title in the sidebar header */
  subtitle = input<string>('');

  /** Optional Material icon name shown on the tag and panel header */
  icon = input<string>('view_sidebar');

  /** Optional badge count/text shown on the tag */
  badge = input<string | number | null>(null);
}
