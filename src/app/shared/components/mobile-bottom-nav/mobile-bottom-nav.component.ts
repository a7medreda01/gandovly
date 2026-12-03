import { Component, inject, signal, HostListener } from '@angular/core';
import { RouterModule } from '@angular/router';
import { CartService } from '../../../core/services/cart.service';
import { SettingsService } from '../../../core/services/settings.service';
import { LanguageService } from '../../../core/services/language.service';

@Component({
  selector: 'app-mobile-bottom-nav', standalone: true, imports: [RouterModule],
  template: `
    @if (settings.settings().showMobileBottomNav !== false && settings.settings().storeLayout?.showMobileBottomNav !== false) {
      <nav class="store-bottom-nav" [class.compact]="compact()" [style.grid-template-columns]="'repeat(' + (2 + (settings.settings().storeLayout?.onlineOrdering !== false ? 1 : 0) + (settings.settings().storeLayout?.showOrdersPage !== false ? 1 : 0)) + ',minmax(0,1fr))'" [attr.aria-label]="language.text('التنقل في المتجر', 'Store Navigation')">
        <a routerLink="/" routerLinkActive="active" ariaCurrentWhenActive="page" [routerLinkActiveOptions]="{exact: true}"><i class="bi bi-house-door" aria-hidden="true"></i><span>{{ language.text('الرئيسية', 'Home') }}</span></a>
        <a routerLink="/menu" routerLinkActive="active" ariaCurrentWhenActive="page"><i class="bi bi-grid" aria-hidden="true"></i><span>{{ language.text(settings.settings().labelProducts || 'المنتجات', 'Products') }}</span></a>
        @if(settings.settings().storeLayout?.onlineOrdering !== false){<button type="button" (click)="cart.toggleDrawer()" [attr.aria-label]="language.text('السلة، ' + cart.totalItemsCount() + ' منتج', 'Cart, ' + cart.totalItemsCount() + ' items')"><span class="cart-icon"><i class="bi bi-bag" aria-hidden="true"></i>@if(cart.totalItemsCount() && settings.settings().showCartBadge !== false) { <b>{{cart.totalItemsCount()}}</b> }</span><span>{{ language.text(settings.settings().labelCart || 'السلة', 'Cart') }}</span></button>}
        @if(settings.settings().storeLayout?.showOrdersPage !== false){<a routerLink="/account" routerLinkActive="active" ariaCurrentWhenActive="page"><i class="bi bi-person" aria-hidden="true"></i><span>{{ language.text(settings.settings().labelOrders || 'حسابي', 'Account') }}</span></a>}
      </nav>
    }
  `,
  styles: [`
    :host { display: none; }
    @media(max-width: 767px) {
      :host { display: block; }
      .store-bottom-nav {
        position: fixed;
        z-index: 1040;
        inset-inline: 12px;
        margin-inline: auto;
        width: calc(100% - 24px);
        max-width: 520px;
        bottom: max(12px, env(safe-area-inset-bottom));
        display: grid;
        grid-template-columns: repeat(4, minmax(0, 1fr));
        min-height: 56px;
        padding: 4px 6px;
        border: 1px solid rgba(255, 255, 255, 0.68);
        border-radius: 999px;
        background: color-mix(in srgb, var(--navbar-bg, #ffffff) 74%, transparent);
        backdrop-filter: blur(22px) saturate(180%);
        -webkit-backdrop-filter: blur(22px) saturate(180%);
        color: var(--navbar-text, #475569);
        box-shadow: 0 10px 32px rgba(15, 23, 42, 0.12), inset 0 1px 0 rgba(255, 255, 255, 0.85);
        transition: width .28s cubic-bezier(0.22, 1, 0.36, 1), max-width .28s cubic-bezier(0.22, 1, 0.36, 1), padding .22s ease, min-height .22s ease, background .22s ease;
      }
      a, button {
        display: flex;
        flex-direction: column;
        justify-content: center;
        align-items: center;
        gap: 3px;
        min-height: 46px;
        min-width: 0;
        padding: 4px 2px;
        border: 0;
        background: none;
        border-radius: 999px;
        color: inherit;
        text-decoration: none;
        font-size: .72rem;
        font-weight: 700;
        line-height: 1.25;
        transition: all 0.2s ease;
      }
      .store-bottom-nav.compact {
        width: 56%;
        min-width: 210px;
        max-width: 250px;
        min-height: 48px;
        padding: 4px 6px;
        background: rgba(255, 255, 255, 0.78);
      }
      .store-bottom-nav.compact a,
      .store-bottom-nav.compact button {
        min-height: 40px;
        padding: 4px;
        gap: 0;
      }
      .store-bottom-nav.compact a > span:not(.cart-icon),
      .store-bottom-nav.compact button > span:not(.cart-icon) {
        display: none;
      }
      .store-bottom-nav.compact i {
        font-size: 20px;
      }
      @media(prefers-reduced-motion:reduce) { .store-bottom-nav { transition: none; } }
      a.active {
        background: color-mix(in srgb, var(--primary-color, #0d2b45) 12%, rgba(255, 255, 255, 0.65));
        color: var(--primary-color, #0d2b45);
        font-weight: 800;
      }
      i { font-size: 19px; line-height: 1; }
      .cart-icon { position: relative; display: inline-flex; align-items: center; justify-content: center; }
      b { position: absolute; top: -7px; inset-inline-end: -11px; min-width: 17px; height: 17px; padding-inline: 4px; border-radius: 999px; background: #dc2626; color: #fff; font-size: 10px; line-height: 15px; text-align: center; border: 1.5px solid #fff; }
    }
  `]
})
export class MobileBottomNavComponent {
  readonly compact = signal(false);
  private lastScrollY = 0;
  @HostListener('window:scroll') onScroll() {
    const y = window.scrollY;
    if (y < 32) this.compact.set(false);
    else if (y > this.lastScrollY + 4) this.compact.set(true);
    else if (y < this.lastScrollY - 4) this.compact.set(false);
    this.lastScrollY = y;
  }
  readonly cart = inject(CartService);
  readonly settings = inject(SettingsService);
  readonly language = inject(LanguageService);
}
