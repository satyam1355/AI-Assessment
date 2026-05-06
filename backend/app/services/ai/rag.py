from langchain.chains import RetrievalQA
from langchain.prompts import PromptTemplate
from app.services.ai.gemini import gemini_service
from app.services.vector.faiss import vector_service

class RAGService:
    def get_qa_chain(self, file_id: str):
        vector_db = vector_service.load_vector_index(file_id)
        if not vector_db:
            raise Exception("Vector index not found for this file")
        
        template = """
        Use the following pieces of context to answer the question at the end. 
        If you don't know the answer, just say that you don't know.
        
        {context}
        
        Question: {question}
        Helpful Answer:"""
        
        QA_PROMPT = PromptTemplate(
            template=template, input_variables=["context", "question"]
        )

        # We pass the gemini_service.llm directly
        return RetrievalQA.from_chain_type(
            llm=gemini_service.llm,
            chain_type="stuff",
            retriever=vector_db.as_retriever(search_kwargs={"k": 4}),
            chain_type_kwargs={"prompt": QA_PROMPT},
            return_source_documents=True
        )

rag_service = RAGService()
