from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlmodel import select

from db.database import get_session
from models.models import CryptoAsset, PriceHistory
from services.ingestion import ingest_markets

router = APIRouter(prefix="/markets", tags=["markets"])


@router.get("/")
async def get_markets(session: AsyncSession = Depends(get_session)):
    """Return latest snapshot of all tracked assets."""
    result = await session.execute(
        select(CryptoAsset).order_by(CryptoAsset.market_cap.desc())
    )
    assets = result.scalars().all()
    return {"data": assets, "count": len(assets)}


@router.get("/prices")
async def get_price(
    symbol: str = Query(..., description="e.g. BTC"),
    session: AsyncSession = Depends(get_session),
):
    """Return latest price for a single symbol."""
    result = await session.execute(
        select(CryptoAsset).where(CryptoAsset.symbol == symbol.upper())
    )
    asset = result.scalar_one_or_none()
    if not asset:
        raise HTTPException(status_code=404, detail=f"Symbol {symbol} not found.")
    return asset


@router.get("/history")
async def get_history(
    symbol: str = Query(..., description="e.g. BTC"),
    limit: int = Query(100, ge=1, le=500),
    session: AsyncSession = Depends(get_session),
):
    """Return price history for a symbol."""
    result = await session.execute(
        select(PriceHistory)
        .where(PriceHistory.symbol == symbol.upper())
        .order_by(PriceHistory.timestamp.desc())
        .limit(limit)
    )
    rows = result.scalars().all()
    rows_sorted = sorted(rows, key=lambda r: r.timestamp)
    return {"symbol": symbol.upper(), "data": rows_sorted, "count": len(rows_sorted)}


@router.post("/ingest")
async def trigger_ingest(session: AsyncSession = Depends(get_session)):
    """Manually trigger market data ingestion."""
    count = await ingest_markets(session)
    return {"message": f"Ingested {count} assets successfully."}
