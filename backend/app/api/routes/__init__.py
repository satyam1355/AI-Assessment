from fastapi import APIRouter
from app.api.routes import upload
from app.websocket import chat

router = APIRouter()

router.include_router(upload.router, prefix="/upload", tags=["upload"])
router.include_router(chat.router, prefix="/chat", tags=["chat"])
