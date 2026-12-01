# Yutori interface fork

A self-contained fork of the public interface at https://yutori.trade/, captured November 30, 2026 (America/New_York). Includes the landing page, terminal, stake, docs and stats routes, original fonts, shaders, reveal animations, hover behavior, chart, calculator and responsive styling.

## Run

Requires Node.js 22+. Run `npm ci` before the first build. The Kyrion landing page uses self-hosted Three.js, GSAP/ScrollTrigger, and Lenis.

The Kyrion visual system uses self-hosted Geist Serif for display type, Geist for the interface, and Geist Mono for financial numbers. Font files come from the official Vercel Geist repository; license and author notices are included in `src/fonts/`. The current landing-page composition is consolidated in `src/landing-v2.css`, with shared typography in `src/fonts.css`. Its mineral materials are procedural, and the protocol summary uses the captured treasury snapshot.

```sh
npm run build
npm run dev
```

Open http://127.0.0.1:4173. On Windows PowerShell, use `npm.cmd` if script execution policy blocks `npm.ps1`.

```sh
npm test
npm run check
```

## What works

- Landing page navigation, scrolling, ticker, animated WebGL background, interactive payoff calculator and sliders.
- Terminal market categories, search, 49 markets, four candle intervals, hover chart details, call/put direction, strike, duration, quarterlies, margin, leverage, Hard Floor and order estimates.
- Connect a **demo wallet** to open and close simulated positions, inspect position details, stake/unstake, add/withdraw engine fuel and claim demo rewards. Balances and positions persist in this browser.
- Unstaking retains the reference's seven-day delay. Demo expiry settlement uses the captured market mark.
- Documentation navigation and the reference's public aggregate statistics.

## Boundaries

This is a **public-build interface fork**, not the original React/Next.js source repository. `reference/dist` preserves the captured public build; `scripts/build.mjs` applies narrow, checked adapters. Editable independent code lives in `src/`. The public engine source was inspected only to understand response types.

Market prices, candles, volatility and public aggregate stats are **snapshots**, not a live feed. The badge identifies the capture date. Position P&L is a simplified Black-Scholes simulation on a fixed captured mark; it is not the reference's delta-hedging execution engine. No rebalance worker, actual fees/funding, token contracts, wallet signing, Hyperliquid trading, withdrawals or real rewards are implemented. The demo has no backend and no real wallet access. A same-origin content security policy blocks network access to the original engine and chain RPC services.

The original share action opens a local position-details dialog; positions are not published as public share links. The original docs and public external links retain their reference destinations. Reference screenshots and mobile visual QA remain unverified because browser automation was unavailable in this environment.

## Layout

- `reference/dist/`: preserved public HTML, CSS, JS, fonts and imagery.
- `data/`: public read-only market and aggregate snapshots plus capture metadata.
- `src/demo-model.js`: validated, persistent local order/staking model.
- `src/runtime.js`: React hook adapter, same-origin data layer, demo wallet dialog and static route handling.
- `src/fork.css`: small demo-specific interface additions.
- `scripts/build.mjs`: deterministic static output generation with adapter-boundary checks.
- `scripts/check.mjs`: JavaScript syntax, local asset and snapshot checks.
- `tests/`: model accounting, validation, expiry and persistence tests.
- `dist/`: deployable static output.

To refresh public market snapshots, run `npm run capture:data`, then build again. Existing demo positions retain their entry values. Preserve the reference snapshot when changing adapters; incompatible upstream chunks intentionally fail the build.

The reference branding and public assets remain attributable to Yutori. Review rights before redistributing or using the branding for a production product.
