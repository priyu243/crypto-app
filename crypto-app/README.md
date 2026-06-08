# CryptoLens — Crypto Market Data & Analytics Application

A full-stack crypto market intelligence platform built with **FastAPI + React**.

---

## Architecture Overview

```
crypto-app/
├── backend/
│   ├── main.py                  # FastAPI app, lifespan hooks
│   ├── requirements.txt
│   ├── db/
│   │   └── database.py          # Async SQLite engine, session factory
│   ├── models/
│   │   └── models.py            # SQLModel ORM: CryptoAsset, PriceHistory, StrategyResult
│   ├── routers/
│   │   ├── markets.py           # GET /markets, /prices, /history  |  POST /ingest
│   │   ├── analytics.py         # GET /analytics, /analytics/history
│   │   └── strategy.py          # POST /strategy/run  |  GET /strategy/results, /strategy/list
│   ├── services/
│   │   ├── ingestion.py         # CoinGecko + Binance HTTP fetch + DB persist
│   │   ├── analytics.py         # Pandas/NumPy analytics computations
│   │   └── scheduler.py         # APScheduler — 5-minute ingestion job
│   └── strategies/
│       └── strategies.py        # BaseStrategy, MovingAverageCrossover, MomentumThreshold
└── frontend/
    ├── public/index.html
    └── src/
        ├── App.js               # Root component, tab routing, state
        ├── utils/api.js         # Axios wrappers for all endpoints
        └── components/
            ├── Header.js
            ├── MarketTable.js
            ├── PriceChart.js    # Recharts AreaChart + BarChart
            ├── AnalyticsPanel.js
            └── StrategyPanel.js
```

---

## Data Sources

| Source | Usage |
|--------|-------|
| **CoinGecko** `/coins/markets` | Latest price, volume, market cap, 24h change for top-10 assets |
| **Binance** `/api/v3/klines` | Hourly OHLCV candle history (up to 100 candles) |

Both sources are free and require no API key.

---

## Setup Instructions

### Prerequisites
- Python 3.10+
- Node.js 20 / npm
- (Optional) virtualenv

---

### Backend

```bash
cd backend

# Create virtual environment
python -m venv venv
source venv/bin/activate          # Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Start the server
uvicorn main:app --reload --port 8000
```

On first startup the app will:
1. Create `crypto.db` (SQLite)
2. Fetch market data from CoinGecko
3. Start the APScheduler background job (re-ingests every 5 minutes)

API docs available at: **http://localhost:8000/docs**

---

### Frontend

```bash
cd frontend
npm install
npm start          # Runs on http://localhost:3000
```

The React app proxies `/markets`, `/analytics`, `/strategy` to `http://localhost:8000` via the `proxy` field in `package.json`.

---

## API Reference

### Market Data
| Method | Path | Description |
|--------|------|-------------|
| GET | `/markets/` | All assets (latest snapshot) |
| GET | `/markets/prices?symbol=BTC` | Single asset price |
| GET | `/markets/history?symbol=BTC&limit=100` | Price history |
| POST | `/markets/ingest` | Manual data refresh |

### Analytics
| Method | Path | Description |
|--------|------|-------------|
| GET | `/analytics/?window=24` | All asset analytics |
| GET | `/analytics/history?symbol=BTC` | History for charting |

### Strategy
| Method | Path | Description |
|--------|------|-------------|
| POST | `/strategy/run` | Run a strategy (body: `{strategy, symbols}`) |
| GET | `/strategy/results` | Stored strategy results |
| GET | `/strategy/list` | Available strategies |

---

## Strategy Explanation

### 1. Moving Average Crossover (`moving_average_crossover`)
- Computes **SMA-5** (short) and **SMA-20** (long) on closing prices.
- **BUY** when SMA-5 crosses _above_ SMA-20 (golden cross).
- **SELL** when SMA-5 crosses _below_ SMA-20 (death cross).
- **HOLD** when no crossover occurred in the latest tick.
- Confidence = normalised distance between the two MAs.

### 2. Momentum Threshold (`momentum_threshold`)
- Computes short-term momentum as `(SMA5 / SMA20 - 1) * 100`.
- **BUY** when momentum > +1.5 %.
- **SELL** when momentum < -1.5 %.
- **HOLD** otherwise.
- Threshold is configurable at instantiation.

Both strategies:
- Are completely isolated (`BaseStrategy` ABC).
- Are registered in `STRATEGY_REGISTRY` — adding a new strategy requires only implementing `run()` and registering.
- Output `{signal, confidence, reasoning}` dicts — easy to unit-test.

---

## Analytics Details

| Metric | Description |
|--------|-------------|
| `price_change_pct` | % price change over configurable window |
| `volume_change_pct` | % volume change over configurable window |
| `momentum` | `(SMA5 / SMA20 - 1) * 100` |
| `volatility` | Rolling std-dev of returns × 100 |
| `rank` | Sorted by market cap descending |

---

## Assumptions & Limitations

- **SQLite** is used for simplicity; swap to PostgreSQL by changing `DATABASE_URL` in `db/database.py`.
- CoinGecko free tier has rate limits (~10–30 req/min); the scheduler runs every 5 minutes to stay safe.
- Binance history is ingested on-demand via `/markets/ingest`; for continuous candle ingestion, extend the scheduler job.
- Strategies use in-database snapshots, not real-time websocket streams.
- No authentication / API keys on the backend (educational scope).

---

## Possible Improvements

- [ ] WebSocket endpoint for real-time price streaming
- [ ] Redis caching layer for analytics results
- [ ] Celery + Redis for distributed job scheduling
- [ ] Backtesting module to evaluate strategy P&L on historical data
- [ ] Portfolio tracker with user accounts
- [ ] Add RSI, MACD, Bollinger Band indicators
- [ ] PostgreSQL + Alembic migrations for production
- [ ] Docker Compose for one-command setup
- [ ] Unit tests for strategy and analytics modules
