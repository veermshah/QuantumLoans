# Quantum Loans

Overcollateralized crypto lending: deposit crypto as collateral, borrow cash
against it without selling, and track loan health with live market data.

**First place, Fintech Hackathon Challenge, [HackFin 2024: Quantum Drift](https://hackfin2024.devpost.com/)**
([Devpost](https://devpost.com/software/quantumloans), [demo video](https://www.youtube.com/watch?v=nQ28joUHcSc))

**Live demo:** https://quantumloans.vercel.app

![Borrow page with live Bitcoin price, LTV and the resulting transaction](docs/borrow.png)

| Home | Dashboard |
|---|---|
| ![Home](docs/home.png) | ![Dashboard with transaction history](docs/dashboard.png) |

## What it does

- **Borrow** against BTC or ETH collateral. The page pulls live prices from
  CoinGecko and shows loan-to-value and the rate before you commit.
- **Lend** tokens for a fixed term at a rate that rises with the amount.
- **Crypto Health** scores an asset from its market data and opens a chat
  that explains the risk in plain language.
- **Dashboard** with wallet assets, a TradingView chart and transaction history.
- **MetaMask** wallet connection.

## About the hosted demo

The frontend is deployed on its own. The hackathon build talks to the Flask
backend in `python-backend/` on `localhost:5000`, which isn't hosted, so the
deployed site runs in a labeled **demo mode**: lend, borrow and transaction
history are answered in the browser by a port of the backend's logic (same
rate schedule, 2% borrow fee and response format), kept for the browser
session. Nothing touches a chain or a wallet. Market data is still live. The
AI chat on the Crypto Health page shows a note instead of an analysis.

To point the frontend at a running backend instead, build with
`VITE_API_URL=https://your-backend`. The shim lives in
[`frontend/src/demoMode.js`](frontend/src/demoMode.js) and does nothing in local
development.

## Project layout

- `frontend/`: React + Vite + Tailwind app (MUI charts, Spline 3D, MetaMask SDK)
- `python-backend/`: Flask API for lending, borrowing and transaction history,
  with a simulated token ledger and protocol
- `hardhat/`: Solidity contract for supplying ETH to and borrowing USDC from
  Compound

## Run locally

Frontend:

```sh
cd frontend
npm install
npm run dev
```

Backend:

```sh
cd python-backend
pip install -r requirements.txt
python app.py
```

Optional keys: set `VITE_COINGECKO_API_KEY` in `frontend/.env.local` for a CoinGecko demo key (it works without one at a lower rate limit). `python-backend/compound-interaction.py` reads `SEPOLIA_RPC_URL` and `PRIVATE_KEY` from the environment.

## Team

| | Main areas |
|---|---|
| **Veer Shah** ([@veermshah](https://github.com/veermshah)) | Landing, Lend, Borrow and Crypto Health pages, the AI risk chat, and most of the UI. Top contributor (14 of 36 commits). |
| **Alan Roybal** ([@AlanRoybal](https://github.com/AlanRoybal)) | Navbar, dashboard, wallet assets and transaction history |
| **Viswa Kotra** ([@vk1815918](https://github.com/vk1815918)) | Python backend and protocol model, Solidity contract, frontend-backend integration |

## FAQs

### 1. What is an overcollateralized crypto loan?

An overcollateralized crypto loan requires you to deposit more cryptocurrency as collateral than the amount you wish to borrow. For example, to borrow $100 worth of stablecoins, you might need to lock up $150 worth of Bitcoin or Ethereum.

### 2. Why do I need to overcollateralize my loan?

Overcollateralization protects lenders against the volatility of cryptocurrency prices. By requiring more collateral, lenders mitigate the risk of the collateral's value decreasing sharply.

### 3. How does overcollateralization work?

If you want to borrow $100, you'll deposit $150 of cryptocurrency as collateral. If the collateral's value drops significantly, you may need to add more funds or risk liquidation.

### 4. What happens if my collateral’s value drops?

If your collateral's value falls below a certain point, the platform may liquidate some or all of it to repay the loan, ensuring lenders recover their funds despite market fluctuations.

### 5. How much collateral do I need for a crypto loan?

Collateral requirements vary by platform but typically start at **150%** of the loan amount. This means you'd need $150 in collateral for a $100 loan.

### 6. What happens if my loan is liquidated?

Upon liquidation, the platform sells your collateral to repay the loan. You may lose part or all of your collateral and could still owe additional fees.

### 7. Can I get my collateral back?

Yes! Once you repay your loan (including any interest or fees), you can withdraw your collateral. If your collateral hasn't been liquidated, you'll get back the full amount.

### 8. Why choose an overcollateralized loan over selling crypto?

- **Tax Efficiency**: Borrowing doesn't trigger taxable events.
- **Investment Strategy**: Retain ownership of crypto assets expecting future value increase.
- **Liquidity Needs**: Access funds without selling your holdings.

### 9. Is there interest on overcollateralized loans?

Yes, most platforms charge interest on loans. The rate depends on the platform and type of loan, and it can be fixed or variable.
