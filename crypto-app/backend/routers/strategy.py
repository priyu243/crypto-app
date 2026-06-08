from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession
from sqlmodel import select

from db.database import get_session
from models.models import PriceHistory, StrategyResult
from services.analytics import load_history_df
from strategies.strategies import get_strategy, list_strategies, STRATEGY_REGISTRY

router = APIRouter(prefix="/strategy", tags=["strategy"])


class StrategyRunRequest(BaseModel):
    strategy: str = "moving_average_crossover"
    symbols: Optional[List[str]] = None  # None = run on all tracked symbols


@router.post("/run")
async def run_strategy(
    body: StrategyRunRequest,
    session: AsyncSession = Depends(get_session),
):
    """Run a strategy against all (or selected) assets and store results."""
    strategy = get_strategy(body.strategy)
    if not strategy:
        raise HTTPException(
            status_code=400,
            detail=f"Unknown strategy '{body.strategy}'. Available: {list_strategies()}",
        )

    # Determine symbols to process
    if body.symbols:
        symbols = [s.upper() for s in body.symbols]
    else:
        result = await session.execute(
            select(PriceHistory.symbol).distinct()
        )
        symbols = [row[0] for row in result.all()]

    if not symbols:
        return {"message": "No data available. Please ingest market data first.", "results": []}

    results = []
    for sym in symbols:
        df = await load_history_df(sym, session, limit=200)
        if df.empty:
            continue

        output = strategy.run(df)

        sr = StrategyResult(
            symbol=sym,
            strategy_name=strategy.name,
            signal=output["signal"],
            confidence=output.get("confidence"),
            reasoning=output.get("reasoning"),
        )
        session.add(sr)
        results.append({
            "symbol": sym,
            "signal": output["signal"],
            "confidence": output.get("confidence"),
            "reasoning": output.get("reasoning"),
        })

    await session.commit()
    return {
        "strategy": strategy.name,
        "ran_on": len(results),
        "results": results,
    }


@router.get("/results")
async def get_results(
    strategy: Optional[str] = Query(None),
    symbol: Optional[str] = Query(None),
    limit: int = Query(50, ge=1, le=200),
    session: AsyncSession = Depends(get_session),
):
    """Retrieve stored strategy results."""
    query = select(StrategyResult).order_by(StrategyResult.run_at.desc()).limit(limit)
    if strategy:
        query = query.where(StrategyResult.strategy_name == strategy)
    if symbol:
        query = query.where(StrategyResult.symbol == symbol.upper())

    result = await session.execute(query)
    rows = result.scalars().all()
    return {"data": rows, "count": len(rows)}


@router.get("/list")
async def list_available_strategies():
    """List all available strategy names."""
    return {
        "strategies": [
            {
                "name": name,
                "description": type(s).__doc__.strip() if type(s).__doc__ else "",
            }
            for name, s in STRATEGY_REGISTRY.items()
        ]
    }
