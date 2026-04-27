from fastapi import FastAPI, HTTPException, File, UploadFile, Request
from fastapi.staticfiles import StaticFiles
from fastapi.responses import RedirectResponse
from pydantic import BaseModel
import uvicorn
from app.agent import create_agent
import os
import shutil
import json
import uuid
import hashlib
import secrets
from datetime import datetime, timedelta
from typing import List, Optional

app = FastAPI()

# Mount the static files (HTML, CSS, JS)
app.mount("/static", StaticFiles(directory="static"), name="static")

# Ensure data directory exists
DATA_DIR = "data"
if not os.path.exists(DATA_DIR):
    os.makedirs(DATA_DIR)

# Initialize the agent
agent = create_agent()

# ═══════════════════════════════════════════════════════════════════════════
# AUTH — Simple session-based authentication
# Default credentials: admin / admin123
# ═══════════════════════════════════════════════════════════════════════════

def _hash(pw: str) -> str:
    return hashlib.sha256(pw.encode()).hexdigest()

# User store (username -> hashed password)
# To add more users, append entries here or load from a JSON file
USERS: dict[str, str] = {
    "admin": _hash("admin123"),
}

# In-memory sessions: token -> {username, expiry}
SESSIONS: dict[str, dict] = {}


class LoginRequest(BaseModel):
    username: str
    password: str
    keep_logged_in: bool = False


@app.post("/login")
async def login(request: LoginRequest):
    username = request.username.strip().lower()
    if username not in USERS or USERS[username] != _hash(request.password):
        raise HTTPException(status_code=401, detail="Invalid username or password.")

    token = secrets.token_urlsafe(32)
    days = 30 if request.keep_logged_in else 0
    expiry = datetime.now() + (timedelta(days=days) if days else timedelta(hours=8))
    SESSIONS[token] = {"username": username, "expiry": expiry.isoformat()}

    return {"token": token, "username": username}


@app.get("/verify")
async def verify(request: Request):
    token = _extract_token(request)
    if not token or token not in SESSIONS:
        raise HTTPException(status_code=401, detail="Not authenticated")

    session = SESSIONS[token]
    if datetime.now() > datetime.fromisoformat(session["expiry"]):
        del SESSIONS[token]
        raise HTTPException(status_code=401, detail="Session expired")

    return {"username": session["username"]}


@app.post("/logout")
async def logout(request: Request):
    token = _extract_token(request)
    if token:
        SESSIONS.pop(token, None)
    return {"message": "Logged out"}


def _extract_token(request: Request) -> Optional[str]:
    auth = request.headers.get("Authorization", "")
    if auth.startswith("Bearer "):
        return auth[7:]
    return None


@app.get("/")
async def root():
    return RedirectResponse(url="/static/login.html")

@app.post("/upload")
async def upload_file(file: UploadFile = File(...)):
    allowed_extensions = [".pdf", ".docx", ".pptx"]
    ext = os.path.splitext(file.filename)[1].lower()
    
    if ext not in allowed_extensions:
        raise HTTPException(status_code=400, detail=f"Unsupported file type. Allowed: {', '.join(allowed_extensions)}")
    
    file_path = os.path.join(DATA_DIR, file.filename)
    
    try:
        with open(file_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)
        
        # Re-initialize the agent to pick up new documents
        global agent
        agent = create_agent()
        
        return {"message": f"File '{file.filename}' uploaded successfully and added to knowledge base."}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

# --- Chat History Endpoints ---

HISTORY_DIR = "history"
if not os.path.exists(HISTORY_DIR):
    os.makedirs(HISTORY_DIR)

class Message(BaseModel):
    role: str
    content: str
    timestamp: str

class ChatHistory(BaseModel):
    id: str
    title: str
    messages: List[Message]
    timestamp: str

@app.post("/history/save")
async def save_chat(chat: ChatHistory):
    try:
        file_path = os.path.join(HISTORY_DIR, f"{chat.id}.json")
        with open(file_path, "w") as f:
            json.dump(chat.model_dump(), f)
        return {"message": "Chat saved successfully", "id": chat.id}
    except Exception as e:
        print(f"Error saving chat: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/history")
async def get_all_history():
    history_list = []
    try:
        for filename in os.listdir(HISTORY_DIR):
            if filename.endswith(".json"):
                with open(os.path.join(HISTORY_DIR, filename), "r") as f:
                    data = json.load(f)
                    # Only return metadata for the list
                    history_list.append({
                        "id": data["id"],
                        "title": data["title"],
                        "timestamp": data["timestamp"]
                    })
        # Sort by timestamp descending
        history_list.sort(key=lambda x: x["timestamp"], reverse=True)
        return history_list
    except Exception as e:
        print(f"Error getting history: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/history/{chat_id}")
async def get_chat(chat_id: str):
    file_path = os.path.join(HISTORY_DIR, f"{chat_id}.json")
    if not os.path.exists(file_path):
        raise HTTPException(status_code=404, detail="Chat not found")
    
    try:
        with open(file_path, "r") as f:
            return json.load(f)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.delete("/history/{chat_id}")
async def delete_chat(chat_id: str):
    file_path = os.path.join(HISTORY_DIR, f"{chat_id}.json")
    if os.path.exists(file_path):
        os.remove(file_path)
        return {"message": "Chat deleted"}
    raise HTTPException(status_code=404, detail="Chat not found")

class ChatRequest(BaseModel):
    question: str

@app.post("/chat")
async def chat(request: ChatRequest):
    try:
        response = agent(request.question)
        return {"answer": response}
    except Exception as e:
        print(f"Error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

# Root redirect is now defined above (redirects to login)

if __name__ == "__main__":
    print("Server starting at http://localhost:8000/static/index.html")
    uvicorn.run(app, host="0.0.0.0", port=8000)
