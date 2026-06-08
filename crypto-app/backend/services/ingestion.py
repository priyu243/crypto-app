"""
Data ingestion service.
Fetches top-10 crypto assets from CoinGecko and OHLCV history from Binance.
"""
import logging
from datetime import datetime
from typing import List, Dict, Any

import httpx
from sqlalchemy.ext.asyncio import AsyncSession
from sqlmodel import select, delete

from models.models import CryptoAsset, PriceHistory

logger = logging.getLogger(__name__)

COINGECKO_MARKETS = "https://api.coingecko.com/api/v3/coins/markets"
BINANCE_KLINES = "https://api.binance.com/api/v3/klines"

# Map CoinGecko id → Binance symbol
BINANCE_SYMBOL_MAP = {
    "bitcoin": "BTCUSDT",
    "ethereum": "ETHUSDT",
    "tether": "USDTUSDT",
    "binancecoin": "BNBUSDT",
    "solana": "SOLUSDT",
    "ripple": "XRPUSDT",
    "usd-coin": "USDCUSDT",
    "staked-ether": "ETHUSDT",
    "dogecoin": "DOGEUSDT",
    "cardano": "ADAUSDT",
}

TOP_COINS = list(BINANCE_SYMBOL_MAP.keys())


async def fetch_markets() -> List[Dict[str, Any]]:
    """Fetch top-10 market data from CoinGecko."""
    params = {
        "vs_currency": "usd",
        "order": "market_cap_desc",
        "per_page": 10,
        "page": 1,
        "sparkline": "false",
        "price_change_percentage": "24h",
        "ids": ",".join(TOP_COINS),
    }
    async with httpx.AsyncClient(timeout=15) as client:
        resp = await client.get(COINGECKO_MARKETS, params=params)
        resp.raise_for_status()
        return resp.json()


async def fetch_binance_history(symbol: str, interval: str = "1h", limit: int = 100) -> List[Dict]:
    """Fetch OHLCV candles from Binance for a given symbol."""
    params = {"symbol": symbol, "interval": interval, "limit": limit}
    async with httpx.AsyncClient(timeout=15) as client:
        resp = await client.get(BINANCE_KLINES, params=params)
        resp.raise_for_status()
        raw = resp.json()
    return [
        {
            "timestamp": datetime.utcfromtimestamp(candle[0] / 1000),
            "open": float(candle[1]),
            "high": float(candle[2]),
            "low": float(candle[3]),
            "close": float(candle[4]),
            "volume": float(candle[5]),
        }
        for candle in raw
    ]


async def ingest_markets(session: AsyncSession) -> int:
    """
    Pull latest prices from CoinGecko, upsert CryptoAsset rows,
    and append to PriceHistory.
    Returns count of assets ingested.
    """
    data = await fetch_markets()

    # Clear existing snapshot
    await session.execute(delete(CryptoAsset))

    count = 0
    for coin in data:
        asset = CryptoAsset(
            symbol=coin["symbol"].upper(),
            name=coin["name"],
            price=coin["current_price"] or 0.0,
            volume=coin["total_volume"] or 0.0,
            market_cap=coin.get("market_cap"),
            price_change_24h=coin.get("price_change_24h"),
            price_change_pct_24h=coin.get("price_change_percentage_24h"),
            timestamp=datetime.utcnow(),
        )
        session.add(asset)

        # Append price history snapshot
        hist = PriceHistory(
            symbol=coin["symbol"].upper(),
            price=coin["current_price"] or 0.0,
            volume=coin["total_volume"] or 0.0,
            timestamp=datetime.utcnow(),
        )
        session.add(hist)
        count += 1

    await session.commit()
    logger.info(f"Ingested {count} assets.")
    return count


async def ingest_binance_history(coin_id: str, session: AsyncSession, limit: int = 100):
    """Fetch Binance candles and persist to PriceHistory."""
    binance_sym = BINANCE_SYMBOL_MAP.get(coin_id)
    if not binance_sym:
        logger.warning(f"No Binance mapping for {coin_id}")
        return

    candles = await fetch_binance_history(binance_sym, limit=limit)
    symbol = coin_id.upper()

    for c in candles:
        hist = PriceHistory(
            symbol=symbol,
            price=c["close"],
            volume=c["volume"],
            timestamp=c["timestamp"],
        )
        session.add(hist)

    await session.commit()
    logger.info(f"Ingested {len(candles)} Binance candles for {symbol}.")
