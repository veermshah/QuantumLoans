// Demo mode for the hosted frontend.
//
// The app talks to the Flask backend in python-backend/ at http://127.0.0.1:5000.
// A static deploy has no backend, so when VITE_API_URL is not set in a production
// build, requests to that address are answered in the browser by a small port of
// the backend's /lend, /borrow and /transactions logic (same rates, fees and
// response shapes). Nothing is sent anywhere and no real tokens move.
//
// Set VITE_API_URL to a deployed backend to turn demo mode off; requests are then
// rewritten from http://127.0.0.1:5000 to that URL.
import axios from 'axios';

const LOCAL_API = /^https?:\/\/(127\.0\.0\.1|localhost):5000/;
const API_URL = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');

export const DEMO_MODE = import.meta.env.PROD && !API_URL;

const SUPPORTED = new Set(['USDC', 'ETH', 'ARB', 'BTC']);
const DEMO_USER = 'demo_wallet_address';
const STORE_KEY = 'quantumloans-demo-transactions';

function loadHistory() {
  try {
    return JSON.parse(sessionStorage.getItem(STORE_KEY)) || [];
  } catch {
    return [];
  }
}

function saveHistory(history) {
  try {
    sessionStorage.setItem(STORE_KEY, JSON.stringify(history));
  } catch {
    // storage unavailable: history lasts for this page view only
  }
}

let history = loadHistory();

function txHash() {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

// Same schedule as calculate_dynamic_rate in python-backend/app.py.
function dynamicRate(amount) {
  const rate = 0.03 + Math.floor(amount / 10000) * 0.001;
  return Math.min(rate, 0.05);
}

const round8 = (x) => Math.round(x * 1e8) / 1e8;

function lend(data) {
  const token = String(data.token || '').toUpperCase();
  const amount = Number(data.amount ?? 0);
  const time = Number(data.time ?? 1);
  if (Number.isNaN(amount) || Number.isNaN(time)) {
    return [400, { message: 'Invalid input. Please provide valid token, amount, and time.' }];
  }
  if (!SUPPORTED.has(token)) return [400, { message: `Token "${data.token}" is not supported.` }];
  if (amount <= 0 || time <= 0) return [400, { message: 'Amount and time must be greater than zero.' }];
  const rate = dynamicRate(amount);
  const interest = amount * rate * time;
  const total = amount + interest;
  const hash = txHash();
  history.push({
    tx_hash: hash, transaction_type: 'lend', token, amount, time, rate, interest, total,
    user_address: DEMO_USER, timestamp: new Date().toISOString(),
  });
  saveHistory(history);
  return [200, {
    message: 'Lending successful (demo mode, no real funds).',
    tx_hash: hash, principal: amount, rate: `${(rate * 100).toFixed(2)}%`,
    interest: round8(interest), total: round8(total),
  }];
}

function borrow(data) {
  const token = String(data.token || '').toUpperCase();
  const collateral = String(data.collateral_token || '').toUpperCase();
  const amount = Number(data.amount ?? 0);
  const collateralAmount = Number(data.collateral_amount ?? 0);
  if (Number.isNaN(amount) || Number.isNaN(collateralAmount)) {
    return [400, { message: 'Invalid input. Please provide valid tokens and amounts.' }];
  }
  if (!SUPPORTED.has(token)) return [400, { message: `Token "${data.token}" is not supported.` }];
  if (!SUPPORTED.has(collateral)) {
    return [400, { message: `Collateral token "${data.collateral_token}" is not supported.` }];
  }
  if (amount <= 0 || collateralAmount <= 0) return [400, { message: 'Amounts must be greater than zero.' }];
  const feeRate = 0.02;
  const fee = amount * feeRate;
  const totalDue = amount + fee;
  const hash = txHash();
  history.push({
    tx_hash: hash, transaction_type: 'borrow', token, amount, collateral_token: collateral,
    collateral_amount: collateralAmount, fee_rate: feeRate, fee, total_due: totalDue,
    user_address: DEMO_USER, timestamp: new Date().toISOString(),
  });
  saveHistory(history);
  return [200, {
    message: 'Borrowing successful (demo mode, no real funds).',
    tx_hash: hash, token, amount, collateral_token: collateral, collateral_amount: collateralAmount,
    fee_rate: `${(feeRate * 100).toFixed(2)}%`, fee: round8(fee), total_due: round8(totalDue),
  }];
}

function assistant() {
  return [200, {
    status: 'success',
    message:
      'The AI market analysis runs on the project backend, which is not part of this hosted demo. ' +
      'Run python-backend locally (see the README) to use it. The price, volume and health data ' +
      'shown on this page are live from CoinGecko.',
  }];
}

function route(method, path, body) {
  let data = {};
  try {
    data = typeof body === 'string' && body ? JSON.parse(body) : body || {};
  } catch {
    data = {};
  }
  if (method === 'GET' && path === '/transactions') return [200, { transactions: [...history] }];
  if (method === 'POST' && path === '/lend') return lend(data);
  if (method === 'POST' && path === '/borrow') return borrow(data);
  if (method === 'POST' && path === '/openai') return assistant();
  return [404, { message: 'Not available in demo mode.' }];
}

const pathOf = (url) => new URL(url).pathname.replace(/\/+$/, '') || '/';

export function installApiShim() {
  const realFetch = window.fetch.bind(window);

  window.fetch = async (input, init = {}) => {
    const url = typeof input === 'string' ? input : input?.url;
    if (!url || !LOCAL_API.test(url)) return realFetch(input, init);
    if (!DEMO_MODE) return realFetch(url.replace(LOCAL_API, API_URL), init);
    await new Promise((r) => setTimeout(r, 400)); // feel like a network call
    const [status, payload] = route((init.method || 'GET').toUpperCase(), pathOf(url), init.body);
    return new Response(JSON.stringify(payload), {
      status,
      headers: { 'Content-Type': 'application/json' },
    });
  };

  axios.interceptors.request.use((config) => {
    if (!config.url || !LOCAL_API.test(config.url)) return config;
    if (!DEMO_MODE) return { ...config, url: config.url.replace(LOCAL_API, API_URL) };
    const [status, payload] = route((config.method || 'get').toUpperCase(), pathOf(config.url), config.data);
    return {
      ...config,
      adapter: async () => {
        if (status >= 400) {
          const err = new Error(payload.message);
          err.response = { status, data: payload };
          throw err;
        }
        return { data: payload, status, statusText: 'OK', headers: {}, config };
      },
    };
  });
}

export function mountDemoBanner() {
  if (!DEMO_MODE) return;
  const bar = document.createElement('div');
  bar.setAttribute('role', 'note');
  bar.textContent =
    'Demo mode: lending, borrowing and transaction history run in your browser with the ' +
    "backend's rates and fees. No wallet funds move. Market data is live from CoinGecko.";
  Object.assign(bar.style, {
    position: 'fixed', left: '0', right: '0', bottom: '0', zIndex: '9999',
    padding: '8px 16px', font: '13px/1.4 system-ui, sans-serif', textAlign: 'center',
    background: '#1e293b', color: '#fde68a', borderTop: '1px solid #f59e0b',
  });
  document.body.appendChild(bar);
  document.body.style.paddingBottom = '48px';
}
