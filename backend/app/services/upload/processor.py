from app.core.database.mongodb import db_instance
from app.services.transcription.whisper import transcription_service
from app.services.vector.faiss import vector_service
from bson import ObjectId

async def process_file(file_id: str):
    db = db_instance.db
    if not db:
        return
        
    file_doc = await db.files.find_one({"_id": ObjectId(file_id)})
    if not file_doc:
        return

    await db.files.update_one({"_id": ObjectId(file_id)}, {"$set": {"status": "processing"}})

    try:
        content_text = ""
        file_type = file_doc["file_type"]
        file_path = file_doc["file_path"]

        if file_type in ["audio", "video"]:
            transcript_data = transcription_service.transcribe(file_path)
            content_text = transcript_data.text
            segments = getattr(transcript_data, 'segments', [])
            await db.files.update_one(
                {"_id": ObjectId(file_id)}, 
                {"$set": {"transcript": segments}}
            )
        elif file_type == "document":
            from PyPDF2 import PdfReader
            reader = PdfReader(file_path)
            content_text = "".join([page.extract_text() or "" for page in reader.pages])

        if content_text:
            vector_service.create_vector_index(content_text, file_id)

        await db.files.update_one(
            {"_id": ObjectId(file_id)}, 
            {"$set": {"status": "completed"}}
        )
    except Exception as e:
        await db.files.update_one(
            {"_id": ObjectId(file_id)}, 
            {"$set": {"status": "failed", "error_message": str(e)}}
        )
