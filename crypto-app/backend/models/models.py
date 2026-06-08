from typing import Optional
from datetime import datetime
from sqlmodel import SQLModel, Field


class CryptoAsset(SQLModel, table=True):
    """Stores the latest market snapshot per asset."""
    id: Optional[int] = Field(default=None, primary_key=True)
    symbol: str = Field(index=True)
    name: str
    price: float
    volume: float
    market_cap: Optional[float] = None
    price_change_24h: Optional[float] = None
    price_change_pct_24h: Optional[float] = None
    timestamp: datetime = Field(default_factory=datetime.utcnow)


class PriceHistory(SQLModel, table=True):
    """Stores historical price snapshots per asset."""
    id: Optional[int] = Field(default=None, primary_key=True)
    symbol: str = Field(index=True)
    price: float
    volume: float
    timestamp: datetime = Field(default_factory=datetime.utcnow)


class StrategyResult(SQLModel, table=True):
    """Stores strategy run results."""
    id: Optional[int] = Field(default=None, primary_key=True)
    symbol: str = Field(index=True)
    strategy_name: str
    signal: str  # BUY / SELL / HOLD
    confidence: Optional[float] = None
    reasoning: Optional[str] = None
    run_at: datetime = Field(default_factory=datetime.utcnow)
