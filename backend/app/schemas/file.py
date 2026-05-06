from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime

class FileBase(BaseModel):
    filename: str
    file_type: str  # 'document', 'audio', 'video', 'image'
    size: int
    status: str = "pending"

class FileResponse(FileBase):
    id: str
    created_at: datetime
    summary: Optional[str] = None
    transcript: Optional[str] = None
    
    class Config:
        from_attributes = True

class FileUpdate(BaseModel):
    status: Optional[str] = None
    summary: Optional[str] = None
    transcript: Optional[str] = None
