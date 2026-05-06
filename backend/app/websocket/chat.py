from fastapi import APIRouter, WebSocket, WebSocketDisconnect
from app.services.ai.rag import rag_service
import json

router = APIRouter()

@router.websocket("/stream/{file_id}")
async def websocket_chat_stream(websocket: WebSocket, file_id: str):
    await websocket.accept()
    try:
        qa_chain = rag_service.get_qa_chain(file_id)
        
        while True:
            data = await websocket.receive_text()
            message_data = json.loads(data)
            question = message_data.get("question")

            if not question:
                continue

            try:
                # With Langchain and Gemini, streaming needs specific setup
                # For simplicity in this demo, we can stream chunks manually
                # if full AsyncCallbackHandler is complex for Gemini integration.
                # However, Gemini supports astream(). Let's use it if possible.
                
                # We will just invoke it and send the full response to keep it reliable,
                # or stream if we can configure the callback.
                
                # Gemini async stream:
                response = await qa_chain.ainvoke({"query": question})
                answer = response.get("result", "")
                
                # Simulating stream for front-end compatibility
                for chunk in answer.split():
                    await websocket.send_text(json.dumps({"token": chunk + " ", "type": "content"}))
                
                sources = [{"content": doc.page_content[:100]} for doc in response.get("source_documents", [])]
                await websocket.send_text(json.dumps({"type": "end", "sources": sources}))
                
            except Exception as e:
                await websocket.send_text(json.dumps({"type": "error", "message": str(e)}))

    except WebSocketDisconnect:
        print(f"Client disconnected from chat stream for file {file_id}")
    except Exception as e:
        print(f"WS error: {e}")
        await websocket.close()
