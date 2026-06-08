"""
Analytics service.
Computes price/volume changes, momentum, and simple rankings
from stored PriceHistory data.
"""
from typing import List, Dict, Any, Optional
from datetime import datetime, timedelta

import numpy as np
import pandas as pd
from sqlalchemy.ext.asyncio import AsyncSession
from sqlmodel import select

from models.models import PriceHistory, CryptoAsset


async def load_history_df(symbol: str, session: AsyncSession, limit: int = 200) -> pd.DataFrame:
    """Load PriceHistory for a symbol into a sorted DataFrame."""
    result = await session.execute(
        select(PriceHistory)
        .where(PriceHistory.symbol == symbol)
        .order_by(PriceHistory.timestamp.asc())
        .limit(limit)
    )
    rows = result.scalars().all()
    if not rows:
        return pd.DataFrame()

    df = pd.DataFrame([{
        "timestamp": r.timestamp,
        "price": r.price,
        "volume": r.volume,
    } for r in rows])
    df["timestamp"] = pd.to_datetime(df["timestamp"])
    df.sort_values("timestamp", inplace=True)
    df.reset_index(drop=True, inplace=True)
    return df


def compute_pct_change(series: pd.Series, window: int) -> Optional[float]:
    """Percentage change over the last `window` data points."""
    if len(series) < window + 1:
        return None
    old = series.iloc[-(window + 1)]
    new = series.iloc[-1]
    if old == 0:
        return None
    return round(((new - old) / old) * 100, 4)


def compute_momentum(prices: pd.Series, short: int = 5, long: int = 20) -> Optional[float]:
    """Simple momentum: ratio of short-term to long-term moving average."""
    if len(prices) < long:
        return None
    short_ma = prices.iloc[-short:].mean()
    long_ma = prices.iloc[-long:].mean()
    if long_ma == 0:
        return None
    return round((short_ma / long_ma - 1) * 100, 4)


def compute_volatility(prices: pd.Series, window: int = 20) -> Optional[float]:
    """Rolling standard deviation as a volatility proxy."""
    if len(prices) < window:
        return None
    returns = prices.pct_change().dropna()
    if len(returns) < window:
        return None
    return round(float(returns.iloc[-window:].std() * 100), 4)


async def compute_analytics(session: AsyncSession, window: int = 24) -> List[Dict[str, Any]]:
    """
    Compute analytics for all tracked assets.
    window: number of history points to look back for price/volume change.
    """
    # Get all known symbols
    result = await session.execute(select(CryptoAsset))
    assets = result.scalars().all()

    analytics = []
    for asset in assets:
        df = await load_history_df(asset.symbol, session, limit=200)

        if df.empty:
            price_change = asset.price_change_pct_24h
            vol_change = None
            momentum = None
            volatility = None
        else:
            price_change = compute_pct_change(df["price"], min(window, len(df) - 1))
            vol_change = compute_pct_change(df["volume"], min(window, len(df) - 1))
            momentum = compute_momentum(df["price"])
            volatility = compute_volatility(df["price"])

        analytics.append({
            "symbol": asset.symbol,
            "name": asset.name,
            "price": asset.price,
            "market_cap": asset.market_cap,
            "price_change_pct": price_change,
            "volume_change_pct": vol_change,
            "momentum": momentum,
            "volatility": volatility,
            "timestamp": asset.timestamp.isoformat(),
        })

    # Rank by market cap
    analytics.sort(key=lambda x: x.get("market_cap") or 0, reverse=True)
    for i, a in enumerate(analytics):
        a["rank"] = i + 1

    return analytics


async def get_symbol_history(symbol: str, session: AsyncSession, limit: int = 100) -> List[Dict]:
    """Return price history list for a given symbol."""
    df = await load_history_df(symbol.upper(), session, limit=limit)
    if df.empty:
        return []
    return df.to_dict(orient="records")
