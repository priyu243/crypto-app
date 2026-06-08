import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from db.database import init_db, AsyncSessionLocal
from routers import markets, analytics, strategy
from services.ingestion import ingest_markets
from services.scheduler import start_scheduler, stop_scheduler

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s | %(levelname)s | %(name)s | %(message)s",
)
logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    # ---------- startup ----------
    logger.info("Initialising database …")
    await init_db()

    logger.info("Running initial market ingestion …")
    async with AsyncSessionLocal() as session:
        try:
            await ingest_markets(session)
        except Exception as e:
            logger.warning(f"Initial ingestion failed (will retry via scheduler): {e}")

    logger.info("Seeding Binance historical candles …")
    from services.ingestion import ingest_binance_history, TOP_COINS
    async with AsyncSessionLocal() as session:
        for coin_id in TOP_COINS[:5]:
            try:
                await ingest_binance_history(coin_id, session, limit=100)
            except Exception as e:
                logger.warning(f"Binance seed failed for {coin_id}: {e}")

    logger.info("Starting background scheduler …")
    start_scheduler()

    yield

    # ---------- shutdown ----------
    stop_scheduler()
    logger.info("Shutdown complete.")


app = FastAPI(
    title="Crypto Market Analytics API",
    description="Market data ingestion, analytics and strategy signals for top-10 crypto assets.",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(markets.router)
app.include_router(analytics.router)
app.include_router(strategy.router)


@app.get("/", tags=["health"])
async def root():
    return {"status": "ok", "message": "Crypto Analytics API is running."}


@app.get("/health", tags=["health"])
async def health():
    return {"status": "healthy"}