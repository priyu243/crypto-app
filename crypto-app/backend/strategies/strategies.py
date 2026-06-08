"""
Strategy module.
Implements two isolated, extensible strategies:
  1. MovingAverageCrossover  – SMA5 vs SMA20 crossover
  2. MomentumThreshold       – price momentum above/below threshold
"""
from abc import ABC, abstractmethod
from typing import Dict, Any, List, Optional

import numpy as np
import pandas as pd


class BaseStrategy(ABC):
    """Abstract base – all strategies implement this interface."""

    name: str = "base"

    @abstractmethod
    def run(self, df: pd.DataFrame) -> Dict[str, Any]:
        """
        Parameters
        ----------
        df : DataFrame with columns [timestamp, price, volume]

        Returns
        -------
        dict with keys: signal, confidence, reasoning
        """

    def _insufficient_data(self, needed: int, got: int) -> Dict[str, Any]:
        return {
            "signal": "HOLD",
            "confidence": 0.0,
            "reasoning": f"Insufficient data: need {needed} points, have {got}.",
        }


class MovingAverageCrossover(BaseStrategy):
    """
    BUY  when short SMA crosses above long SMA.
    SELL when short SMA crosses below long SMA.
    HOLD otherwise.
    """

    name = "moving_average_crossover"

    def __init__(self, short_window: int = 5, long_window: int = 20):
        self.short_window = short_window
        self.long_window = long_window

    def run(self, df: pd.DataFrame) -> Dict[str, Any]:
        if len(df) < self.long_window + 1:
            return self._insufficient_data(self.long_window + 1, len(df))

        prices = df["price"].values
        short_ma = np.mean(prices[-self.short_window:])
        long_ma = np.mean(prices[-self.long_window:])

        # Previous values for crossover detection
        prev_short_ma = np.mean(prices[-(self.short_window + 1):-1])
        prev_long_ma = np.mean(prices[-(self.long_window + 1):-1])

        diff = short_ma - long_ma
        prev_diff = prev_short_ma - prev_long_ma

        confidence = min(abs(diff) / long_ma * 100, 1.0) if long_ma else 0.0

        if prev_diff <= 0 and diff > 0:
            return {
                "signal": "BUY",
                "confidence": round(confidence, 4),
                "reasoning": (
                    f"SMA{self.short_window} ({short_ma:.4f}) crossed above "
                    f"SMA{self.long_window} ({long_ma:.4f})."
                ),
            }
        elif prev_diff >= 0 and diff < 0:
            return {
                "signal": "SELL",
                "confidence": round(confidence, 4),
                "reasoning": (
                    f"SMA{self.short_window} ({short_ma:.4f}) crossed below "
                    f"SMA{self.long_window} ({long_ma:.4f})."
                ),
            }
        else:
            trend = "above" if diff > 0 else "below"
            return {
                "signal": "HOLD",
                "confidence": round(confidence, 4),
                "reasoning": (
                    f"SMA{self.short_window} ({short_ma:.4f}) is {trend} "
                    f"SMA{self.long_window} ({long_ma:.4f}), no crossover."
                ),
            }


class MomentumThreshold(BaseStrategy):
    """
    BUY  when short-term momentum > +threshold %.
    SELL when short-term momentum < -threshold %.
    HOLD otherwise.
    """

    name = "momentum_threshold"

    def __init__(self, short: int = 5, long: int = 20, threshold_pct: float = 1.5):
        self.short = short
        self.long = long
        self.threshold = threshold_pct

    def run(self, df: pd.DataFrame) -> Dict[str, Any]:
        if len(df) < self.long:
            return self._insufficient_data(self.long, len(df))

        prices = df["price"].values
        short_ma = np.mean(prices[-self.short:])
        long_ma = np.mean(prices[-self.long:])

        if long_ma == 0:
            return self._insufficient_data(self.long, 0)

        momentum_pct = (short_ma / long_ma - 1) * 100
        confidence = min(abs(momentum_pct) / (self.threshold * 3), 1.0)

        if momentum_pct > self.threshold:
            return {
                "signal": "BUY",
                "confidence": round(confidence, 4),
                "reasoning": (
                    f"Momentum {momentum_pct:.2f}% > threshold {self.threshold}%."
                ),
            }
        elif momentum_pct < -self.threshold:
            return {
                "signal": "SELL",
                "confidence": round(confidence, 4),
                "reasoning": (
                    f"Momentum {momentum_pct:.2f}% < -{self.threshold}%."
                ),
            }
        else:
            return {
                "signal": "HOLD",
                "confidence": round(confidence, 4),
                "reasoning": (
                    f"Momentum {momentum_pct:.2f}% within ±{self.threshold}% band."
                ),
            }


# Registry – add new strategies here
STRATEGY_REGISTRY: Dict[str, BaseStrategy] = {
    "moving_average_crossover": MovingAverageCrossover(),
    "momentum_threshold": MomentumThreshold(),
}


def get_strategy(name: str) -> Optional[BaseStrategy]:
    return STRATEGY_REGISTRY.get(name)


def list_strategies() -> List[str]:
    return list(STRATEGY_REGISTRY.keys())
