---
name: BharatFlow Vyapar Growth
version: alpha
colors:
  primary: "#0F172A"
  surface: "#FFFFFF"
  surface-muted: "#F8FAFC"
  surface-subtle: "#F1F5F9"
  border: "#E2E8F0"
  border-strong: "#CBD5E1"
  text-primary: "#0F172A"
  text-secondary: "#475569"
  text-muted: "#64748B"
  accent-success: "#059669"
  accent-danger: "#DC2626"
  accent-warning: "#D97706"
  accent-info: "#2563EB"
typography:
  headline-lg:
    fontFamily: "system-ui, -apple-system, sans-serif"
    fontSize: 24px
    fontWeight: 800
    lineHeight: 1.2
  headline-md:
    fontFamily: "system-ui, -apple-system, sans-serif"
    fontSize: 18px
    fontWeight: 700
    lineHeight: 1.3
  body-md:
    fontFamily: "system-ui, -apple-system, sans-serif"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 1.5
  label-sm:
    fontFamily: "system-ui, -apple-system, sans-serif"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 1.4
rounded:
  sm: 6px
  md: 8px
  lg: 12px
spacing:
  xs: 4px
  sm: 8px
  md: 14px
  lg: 20px
components:
  card:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.lg}"
    padding: 16px
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.surface}"
    rounded: "{rounded.md}"
    padding: 10px
---

# BharatFlow AI — Vyapar Growth

## Overview
A clean, high-contrast, mobile-first operations and reconciliation interface for Indian e-commerce sellers (Flipkart, Meesho, D2C). Designed for zero-clutter operational clarity on both warehouse mobile devices and desktop browsers.

## Colors
- **Primary (`#0F172A`):** Deep slate ink for primary actions, headers, and high-contrast text.
- **Surface (`#FFFFFF`) & Muted (`#F8FAFC`):** Crisp white cards over subtle slate backgrounds.
- **Semantic Accents:** Emerald (`#059669`) for verified/profit states, Red (`#DC2626`) for risk/loss/missing states, Amber (`#D97706`) for warnings.

## Typography
- System UI sans-serif stack for instant rendering and native legibility on Android/iOS warehouse devices.
- Tabular numerals (`font-variant-numeric: tabular-nums`) on all KPI counters and currency values.

## Layout
- Mobile-first responsive grid (`repeat(auto-fit, minmax(160px, 1fr))` for KPIs), 44px+ touch targets for packing staff controls, and horizontal-scroll-safe tables.

## Do's and Don'ts
- Do start all KPIs at `0` with zero fake/hardcoded data.
- Do use 1px `#E2E8F0` borders instead of heavy drop shadows.
- Don't use purple gradients or decorative clutter.
