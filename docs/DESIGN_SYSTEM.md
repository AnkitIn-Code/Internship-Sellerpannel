# SellerPanel Design System

## Design Principles

SellerPanel adopts a restrained macOS / iOS-inspired desktop administration aesthetic: neutral Apple-style surfaces, crisp 1px borders, compact information density, tabular numerals for financial/inventory metrics, and a single purple accent (`#7952D9`) reserved for primary actions, active states, selections, and focus rings.

## Color Tokens (`src/styles/index.css`)

| Token | Value | Usage |
|---|---|---|
| `--sp-bg-app` | `#F5F5F7` | Outer application canvas |
| `--sp-bg-sidebar` | `#EEEEF0` | Desktop sidebar surface |
| `--sp-bg-surface` | `#FFFFFF` | Main content workspace & cards |
| `--sp-bg-secondary` | `#F5F5F7` | Subtle nested surfaces, table headers |
| `--sp-text-primary` | `#1D1D1F` | Headings, table primary text, metric values |
| `--sp-text-secondary` | `#636366` | Secondary descriptions & labels (contrast-safe on light surfaces) |
| `--sp-text-subtle` | `#86868B` | Captions, section kickers, table metadata |
| `--sp-text-muted` | `#AEAEB2` | Placeholders and subtle icons |
| `--sp-border` | `#E5E5EA` | Card, table, and divider hairlines |
| `--sp-border-strong` | `#D1D1D6` | Input and interactive control borders |
| `--sp-accent` | `#7952D9` | Primary buttons, active checkboxes, focus rings |
| `--sp-accent-hover` | `#6941C6` | Primary button hover state |
| `--sp-accent-soft` | `#F1ECFC` | Selected table rows and highlighted badges |

## Semantic Status Indicators

Foreground colors are contrast-adjusted against their soft backgrounds to maintain accessible readability (WCAG AA):

| State | Background | Dot | Text |
|---|---|---|---|
| Active / In Stock | `#DCFCE7` | `#16A34A` | `#15803D` |
| Draft | `#F2F2F4` | `#636366` | `#52525B` |
| Low Stock | `#FFF1DC` | `#C77B16` | `#9A5B09` |
| Out of Stock | `#FEE2E2` | `#DC2626` | `#B91C1C` |

## Typography

- **Font stack:** `-apple-system, BlinkMacSystemFont, "Inter", "Segoe UI", sans-serif`
- **Page headings:** `24px`, semibold (`tracking-tight`)
- **Section headings:** `16–18px`, semibold
- **Metric values:** `26–28px`, semibold, `tabular-nums`
- **Body / controls:** `13–14px`
- **Table cells:** `13px`, `tabular-nums` for prices and quantities
- **Metadata / kickers:** `11–12px`

## Geometry & Spacing

- **Scale:** `4px`, `8px`, `12px`, `16px`, `20px`, `24px`, `32px`
- **Buttons:** `32–36px` height, `6–8px` radius
- **Inputs / Selects:** `34–36px` height, `6–8px` radius
- **Cards & Workspace:** `8–12px` radius, 1px `#E5E5EA` border, minimal elevation
- **Table rows:** `48–52px` row height with subtle `#E5E5EA` horizontal dividers
