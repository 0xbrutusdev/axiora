# Yutori interface fork

A self-contained fork of the public interface at https://yutori.trade/, captured November 30, 2026 (America/New_York). Includes the landing page, terminal, stake, docs and stats routes, original fonts, shaders, reveal animations, hover behavior, chart, calculator and responsive styling.

## Run

Requires Node.js 22+. The site build has no runtime dependencies. Run `npm ci` before running tests; React and React DOM are used only to regression-test the captured terminal's rendering.

```sh
npm run build
npm run dev
```

Open http://127.0.0.1:4173. On Windows PowerShell, use `npm.cmd` if script execution policy blocks `npm.ps1`.

```sh
npm test
npm run check
```

## Deploy on Vercel

The repository includes `vercel.json` with the install, build, and output settings. In Vercel, use the repository root (`./`) and the **Other** framework preset. The project requires Node.js 22 or newer.

The public token contract address is an optional build-time setting. In **Project Settings → Environment Variables**, add `NEXT_PUBLIC_AXR_CONTRACT_ADDRESS` with the official EVM address (`0x` plus 40 hexadecimal characters). Select **Production** and, if desired, **Preview**. Redeploy after adding or changing it; the static site embeds the address during the build. It is intentionally public, so never put secrets in this variable. When unset, the site continues to show “CA: coming soon.”

For a local build in PowerShell:

```powershell
$env:NEXT_PUBLIC_AXR_CONTRACT_ADDRESS = "0x..."
npm run build
```

## What works

- Landing page navigation, scrolling, ticker, animated WebGL background, interactive payoff calculator and sliders.
- Terminal market categories, search, 49 markets, four candle intervals, hover chart details, call/put direction, strike, duration, quarterlies, margin, leverage, Hard Floor and order estimates.
- Connect an **installed EVM wallet** (MetaMask, Phantom, or an EIP-6963 provider) to read its public account address and open and close simulated positions, inspect position details, stake/unstake, add/withdraw engine fuel and claim demo rewards. Balances and positions persist in this browser.
- Unstaking retains the reference's seven-day delay. Demo expiry settlement uses the captured market mark.
- Documentation navigation and the reference's public aggregate statistics.

## Boundaries

This is a **public-build interface fork**, not the original React/Next.js source repository. `reference/dist` preserves the captured public build; `scripts/build.mjs` applies narrow, checked adapters. Editable independent code lives in `src/`. The public engine source was inspected only to understand response types.

Mark prices for all 49 supported markets stream from Hyperliquid. The selected market also receives live candles, 24-hour change, funding, volume and open-interest updates. Captured snapshots remain as fallback data; implied volatility and public aggregate stats are still reference snapshots. The badge identifies live-feed status. Position P&L is a simplified Black-Scholes simulation using the latest available mark; it is not the reference's delta-hedging execution engine. Wallet connection reads public accounts through injected EIP-1193 providers. Trading, balances, staking and fuel remain a local simulation; no rebalance worker, token contracts, wallet signing, Hyperliquid trading, withdrawals or real rewards are implemented. The demo has no backend and no real wallet access. The content security policy permits only the public Hyperliquid market stream; it blocks network access to the original engine and chain RPC services.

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

To refresh fallback market snapshots, run `npm run capture:data`, then build again. Existing demo positions retain their entry values. Preserve the reference snapshot when changing adapters; incompatible upstream chunks intentionally fail the build.

The reference branding and public assets remain attributable to Yutori. Review rights before redistributing or using the branding for a production product.
