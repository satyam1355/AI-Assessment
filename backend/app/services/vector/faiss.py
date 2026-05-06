from langchain_community.vectorstores import FAISS
from langchain_text_splitters import RecursiveCharacterTextSplitter
from app.services.ai.gemini import gemini_service
import os

class VectorService:
    def __init__(self):
        self.text_splitter = RecursiveCharacterTextSplitter(
            chunk_size=1000,
            chunk_overlap=200
        )

    def create_vector_index(self, text: str, file_id: str):
        docs = self.text_splitter.create_documents([text])
        if not docs:
            return None
            
        vector_db = FAISS.from_documents(docs, gemini_service.embeddings)
        
        index_path = os.path.join("vector_indices", file_id)
        os.makedirs(os.path.dirname(index_path), exist_ok=True)
        vector_db.save_local(index_path)
        return index_path
        
    def load_vector_index(self, file_id: str):
        index_path = os.path.join("vector_indices", file_id)
        if not os.path.exists(index_path):
            return None
        return FAISS.load_local(
            index_path, 
            gemini_service.embeddings, 
            allow_dangerous_deserialization=True
        )

vector_service = VectorService()
