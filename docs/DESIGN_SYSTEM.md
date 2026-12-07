# Wira Fragrance — Design System

## Direction
Simple, neutral-first, premium. Retain the previously agreed clean product-card layout, direct add, quantity stepper, sticky bottom cart, simple payment. Use original Wira logo when provided. Do not recreate the poster as app background. Its burnt red is an accent only. No large red headers/cart/payment surfaces, no gradients, glassmorphism, heavy shadows, fancy animation or oversized hero. Product imagery provides the visual interest.

## Tokens (light-first)
| Token | Value |
|---|---|
| background | #FAFAFA |
| surface | #FFFFFF |
| foreground | #171717 |
| muted-foreground | #737373 |
| border | #E5E5E5 |
| accent / primary action | #7E2A04 |
| accent-subtle | #F8F0EB |
| success | #15803D |
| warning | #B45309 |
| destructive | #B91C1C |

Approximate visual balance: light neutral dominates, dark neutral for text and cart, red only where interaction or selection requires it (roughly 5% accent, not a strict pixel target). Black price text, white/neutral cards, no red decorative sections. White text on primary red; verify contrast for any text/borders used as controls. Status uses icon + label, not color alone. KBZPay and Telegram marks may retain authentic colors.

## Typography and spacing
Inter + Noto Sans Myanmar or compatible fallback (test Burmese rendering). Body 14–16px, headings 20–24px, Myanmar line-height ~1.8; prices medium/bold with tabular numbers. Base 4px scale, page padding 16px, product grid gap 12px, card radius 12px, button radius 8px, touch targets at least 44px. Use accessible focus, semantic labels and reduced-motion. Keep Myanmar text readable at narrow widths; never shrink to fit. English product names remain English.

## Screen requirements
- Catalog: compact logo/header + cart icon, optional short intro (no oversized hero), two-column cards when width allows, 1:1 product imagery without distortion, brand/name/concentration, 10 ml, stock, black price. Outlined neutral add button (red icon or label only if needed); selected quantity stepper. Sold out visibly disabled. Cards open details without conflicting with add controls. Fixed bottom summary dark neutral or white with border; count + total + clear cart CTA, only one prominent red action. Respect Telegram viewport/safe area and reserve bottom padding.
- Detail: back, image, name/concentration, price, stock, short Myanmar description, scent tags, top/middle/base notes, suitable users and occasions. Text first; optional note images only if assets exist. One bottom primary action. No fake fragrance claims: seed examples labeled; owner must verify each concentration's notes.
- Cart: readable line items, quantity steppers, remove, subtotal and delivery fee if known, total, one checkout action. Empty cart and changed price/stock errors.
- Checkout: prefill name if available, phone, enabled delivery/pickup options, address conditional, fee + final total. One next action. Persist draft; clear labels and inline validation.
- Payment: neutral amount panel; actual KBZPay account/name/QR, copy controls, QR save or bot fallback, step-by-step Myanmar instructions, upload preview and single submit action. Clear receipt review vs confirmed. If QR isn't configured, no fake scannable QR. Link to bot screenshot backup and resume order. Never ask for PIN/OTP.
- Orders: visible status label, total, items and action appropriate to current state; show expired/exception next steps. Admin: neutral compact table/list, review queue, stock forms, explicit confirmations on mutations; use status colors sparingly.

## Myanmar copy samples
- ခြင်းထဲထည့်မည် / ခြင်းကြည့်မည်
- ရွေးချယ်ထားသော ၃ ဘူး / စုစုပေါင်း
- လက်ကျန် ၅ ဘူး / ပစ္စည်းကုန်နေပါသည်
- ငွေချေရန် ဆက်သွားမည်
- ငွေလွှဲရန် / ငွေလွှဲ Screenshot တင်ရန်
- ငွေလွှဲစစ်ဆေးနေပါသည် / အော်ဒါအတည်ပြုပြီးပါပြီ
- Telegram Bot မှ Screenshot ပို့ရန်

## QA
Check 320px, 375px, 390px and 430px widths; real Telegram Android/iOS where available, slow network, keyboard open, safe area and back navigation. Verify sticky actions don't cover content and no horizontal overflow. Avoid reliance on hover. Loading/skeleton and retry without losing selections. No decorative UI at the expense of purchasing.
