from celery import Celery
from app.core.config.settings import settings

celery_app = Celery(
    "worker",
    broker=settings.REDIS_URL,
    backend=settings.REDIS_URL
)

celery_app.conf.update(
    task_serializer="json",
    accept_content=["json"],
    result_serializer="json",
    timezone="UTC",
    enable_utc=True,
    task_routes={
        "app.core.celery_app.process_file_task": "ai-tasks-queue"
    }
)

@celery_app.task(name="app.core.celery_app.process_file_task")
def process_file_task(file_id: str):
    from app.services.upload.processor import process_file
    import asyncio
    
    loop = asyncio.get_event_loop()
    loop.run_until_complete(process_file(file_id))
    return f"Processed {file_id}"
