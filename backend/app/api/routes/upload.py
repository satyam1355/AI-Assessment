import os
import uuid
import magic
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from typing import List
from app.core.database.mongodb import get_database
from app.schemas.file import FileResponse
from app.core.config.settings import settings
from datetime import datetime

router = APIRouter()

ALLOWED_MIME_TYPES = {
    "document": ["application/pdf"],
    "audio": ["audio/mpeg", "audio/wav", "audio/mp4", "audio/x-m4a"],
    "video": ["video/mp4", "video/quicktime", "video/x-msvideo"],
    "image": ["image/jpeg", "image/png", "image/webp"]
}

def get_file_category(mime_type: str) -> str:
    for category, mimes in ALLOWED_MIME_TYPES.items():
        if mime_type in mimes:
            return category
    return None

@router.post("/", response_model=FileResponse)
async def upload_file(
    file: UploadFile = File(...),
    db = Depends(get_database)
):
    content = await file.read()
    
    # Check size
    if len(content) > settings.MAX_UPLOAD_SIZE:
        raise HTTPException(status_code=413, detail="File too large")

    # Validate MIME type
    mime_type = magic.from_buffer(content, mime=True)
    category = get_file_category(mime_type)
    
    if not category:
        raise HTTPException(status_code=400, detail=f"Unsupported file type: {mime_type}")

    # Generate secure filename and path
    file_id = str(uuid.uuid4())
    ext = file.filename.split(".")[-1]
    stored_filename = f"{file_id}.{ext}"
    
    category_dir = os.path.join(settings.UPLOAD_DIR, f"{category}s")
    os.makedirs(category_dir, exist_ok=True)
    file_path = os.path.join(category_dir, stored_filename)

    try:
        with open(file_path, "wb") as buffer:
            buffer.write(content)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"File save failed: {str(e)}")

    file_doc = {
        "filename": file.filename,
        "file_type": category,
        "size": len(content),
        "status": "pending",
        "file_path": file_path,
        "created_at": datetime.utcnow()
    }
    
    result = await db.files.insert_one(file_doc)
    file_doc["id"] = str(result.inserted_id)
    
    # Trigger AI processing task (Celery will be configured later)
    from app.core.celery_app import process_file_task
    process_file_task.delay(file_doc["id"])
    
    return file_doc

@router.get("/", response_model=List[FileResponse])
async def list_files(
    db = Depends(get_database)
):
    cursor = db.files.find({})
    files = await cursor.to_list(length=100)
    for f in files:
        f["id"] = str(f.pop("_id"))
    return files
