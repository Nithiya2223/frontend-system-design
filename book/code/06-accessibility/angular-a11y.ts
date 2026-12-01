// angular-a11y.ts (Angular 17+ with @angular/cdk). Not run in the book sandbox. VERIFY API names for your version.
import { Component, inject, Injectable } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { Title } from '@angular/platform-browser';
import { LiveAnnouncer } from '@angular/cdk/a11y';
import { filter } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class RouteA11y {
  private router = inject(Router);
  private title = inject(Title);
  private announcer = inject(LiveAnnouncer);              // creates a live region for you: announce('text', 'polite')
  init() {
    this.router.events.pipe(filter((e): e is NavigationEnd => e instanceof NavigationEnd)).subscribe(() => {
      const h1 = document.querySelector<HTMLElement>('main h1');
      this.title.setTitle(`${h1?.textContent ?? 'Page'} - Shop`);
      if (h1) { h1.tabIndex = -1; h1.focus(); }
      this.announcer.announce(`${h1?.textContent ?? 'Page'} loaded`, 'polite');
    });
  }
}
// Call RouteA11y.init() once, for example from APP_INITIALIZER or the root component constructor.
// Other CDK helpers worth knowing: cdkTrapFocus (focus trap), FocusMonitor (focus origin), cdkAriaLive, ListKeyManager (arrow-key lists),
// and the MatDialog component, which already traps focus and restores it.

@Component({
  selector: 'app-confirm',
  standalone: true,
  template: `<div cdkTrapFocus cdkTrapFocusAutoCapture role="dialog" aria-modal="true" aria-labelledby="t">
    <h2 id="t">Delete item?</h2><button (click)="cancel()">Cancel</button><button (click)="ok()">Delete</button></div>`,
})
export class ConfirmComponent { cancel() {} ok() {} }
