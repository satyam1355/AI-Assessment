import openai
import os
from app.core.config.settings import settings

class TranscriptionService:
    def __init__(self):
        # We need to make sure OPENAI_API_KEY is available if using Whisper API
        # Or we can use a local Whisper model, but the prompt says Whisper API/OpenAI ASR.
        # Assuming OPENAI_API_KEY is in environment if using Whisper API.
        self.api_key = os.getenv("OPENAI_API_KEY")
        if self.api_key:
            self.client = openai.OpenAI(api_key=self.api_key)
        else:
            self.client = None

    def transcribe(self, file_path: str):
        if not self.client:
            raise Exception("OPENAI_API_KEY not configured for Whisper transcription")
            
        with open(file_path, "rb") as audio_file:
            transcript = self.client.audio.transcriptions.create(
                model="whisper-1", 
                file=audio_file,
                response_format="verbose_json",
                timestamp_granularities=["segment"]
            )
        return transcript

transcription_service = TranscriptionService()
