import axios from "axios";

const BASE = process.env.REACT_APP_API_URL || "http://localhost:8000";

const api = axios.create({ baseURL: BASE });

export const fetchMarkets = () => api.get("/markets/").then((r) => r.data);
export const fetchPrice = (symbol) =>
  api.get(`/markets/prices?symbol=${symbol}`).then((r) => r.data);
export const fetchHistory = (symbol, limit = 100) =>
  api.get(`/markets/history?symbol=${symbol}&limit=${limit}`).then((r) => r.data);
export const triggerIngest = () => api.post("/markets/ingest").then((r) => r.data);

export const fetchAnalytics = (window = 24) =>
  api.get(`/analytics/?window=${window}`).then((r) => r.data);
export const fetchAnalyticsHistory = (symbol, limit = 100) =>
  api.get(`/analytics/history?symbol=${symbol}&limit=${limit}`).then((r) => r.data);

export const listStrategies = () => api.get("/strategy/list").then((r) => r.data);
export const runStrategy = (strategy, symbols = null) =>
  api.post("/strategy/run", { strategy, symbols }).then((r) => r.data);
export const fetchStrategyResults = (strategy = null, symbol = null) => {
  const params = new URLSearchParams();
  if (strategy) params.append("strategy", strategy);
  if (symbol) params.append("symbol", symbol);
  return api.get(`/strategy/results?${params.toString()}`).then((r) => r.data);
};
