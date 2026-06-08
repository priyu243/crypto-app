"""
Background scheduler using APScheduler.
Runs market ingestion every 5 minutes.
"""
import logging
from apscheduler.schedulers.asyncio import AsyncIOScheduler

from db.database import AsyncSessionLocal
from services.ingestion import ingest_markets

logger = logging.getLogger(__name__)

scheduler = AsyncIOScheduler()


async def _ingest_job():
    async with AsyncSessionLocal() as session:
        try:
            count = await ingest_markets(session)
            logger.info(f"[Scheduler] Ingested {count} assets.")
        except Exception as e:
            logger.error(f"[Scheduler] Ingestion failed: {e}")


def start_scheduler():
    scheduler.add_job(_ingest_job, "interval", minutes=5, id="market_ingest")
    scheduler.start()
    logger.info("APScheduler started – market ingestion every 5 minutes.")


def stop_scheduler():
    scheduler.shutdown(wait=False)
    logger.info("APScheduler stopped.")
