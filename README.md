# Daiva

**Community-funded prediction markets on Solana.** Fund a market together, then trade it.

Built for the Solana Foundation *Perps and Prediction Markets* hackathon, on the open-source PREDICT pm-AMM.

- **Try it free on devnet:** https://daiva-rosy.vercel.app (use the "Get test USDC" button; best tested with Solflare)
- **Live on mainnet with real USDC:** https://daiva-mainnet.vercel.app (new domain, so some wallets show an "unverified site" warning)

The full lifecycle (create, fund, launch, claim position, trade, resolve, claim winnings and funder share) has been run end to end on both devnet and mainnet.

## The problem

Niche questions ("Will SOL close above $150 on Dec 15?") never get a prediction market, because nobody wants to put up the liquidity alone. A market with no liquidity can't be traded.

## Who it's for

Community leaders and creators on X and Telegram who want their followers to predict outcomes together.

## How it works

1. **Ask.** Open a vault with a YES/NO question, a USDC funding target and a deadline.
2. **Share.** One link works anywhere. The link preview shows the question and funding progress.
3. **Fund.** People commit USDC (minimum $1). Each side helps set the opening price.
4. **Launch.** Target met: anyone launches the market on the pm-AMM and funders become its liquidity providers. Target missed: everyone refunds 1:1.
5. **Trade.** Anyone buys YES or NO with a live price and quote.
6. **Resolve.** The creator picks the winner when the market ends.
7. **Get paid.** Winning tokens pay $1 each. Funders claim their share of the pool, then claim winnings.

## Roles, honestly

- **Funders** become liquidity providers. They earn from the pool's price dynamics, not from swap fees (fees go to the protocol and the creator). They can lose money to informed traders.
- **Traders** buy YES or NO and win $1 per winning token.
- **Creators** open the vault, resolve the market, and earn half of the 2% swap fee.

## Why Solana

Cheap, fast transactions make $1 commits and small trades practical, which is what a community market needs.

## What is built

- Guided question builder (price questions or free text) with a preview and an "can't be edited" confirmation
- Vault page: commit, refund, launch, claim, share (Telegram, WhatsApp, X) with rich link previews
- Market page: live YES/NO price, quote with slippage guard, buy YES/NO, token balances, creator resolve, funder share claim, claim winnings
- Solana Actions (Blink) endpoint for each vault, plus an in-app preview page: commit USDC straight from a shareable card
- Live stats page from on-chain data (Daiva-opened vaults only)
- Devnet faucet button for test USDC

## What was built during the hackathon

The project began on Nov 29, two days before the hackathon opened, with the landing page, vault create/commit/refund and design. The trade panel, market pricing, resolve/claim flow, stats page, link previews, How it works page and polish were built from Dec 1. Open-source component: `@pm-amm/sdk` (PREDICT).

## Known limits

- Resolution is manual by the creator. There is no oracle yet.
- The underlying pm-AMM program is an unaudited proof of concept.
- The Blink works through our preview page. Showing it as a card inside X needs registration with Dialect, which is not done yet.
- A thin pool moves a lot on small trades, so vaults need meaningful funding targets.

## Run it

```bash
npm install
npm run dev
```

Defaults to devnet. For mainnet, set `NEXT_PUBLIC_CLUSTER=mainnet-beta` and `NEXT_PUBLIC_RPC_URL` in your environment.

## Stack

Next.js 15, React 19, Tailwind 4, Solana wallet adapter, `@pm-amm/sdk`. RPC by Helius.

MIT licensed.
