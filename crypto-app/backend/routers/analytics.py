from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession

from db.database import get_session
from services.analytics import compute_analytics, get_symbol_history

router = APIRouter(prefix="/analytics", tags=["analytics"])


@router.get("/")
async def get_analytics(
    window: int = Query(24, ge=1, le=200, description="Lookback window in data points"),
    session: AsyncSession = Depends(get_session),
):
    """
    Returns per-asset analytics:
    - price_change_pct (over window)
    - volume_change_pct (over window)
    - momentum
    - volatility
    - market_cap rank
    """
    data = await compute_analytics(session, window=window)
    return {"data": data, "window": window}


@router.get("/history")
async def symbol_history(
    symbol: str = Query(...),
    limit: int = Query(100, ge=1, le=500),
    session: AsyncSession = Depends(get_session),
):
    """Return enriched history list for charting."""
    data = await get_symbol_history(symbol, session, limit=limit)
    return {"symbol": symbol.upper(), "data": data}
