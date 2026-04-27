# Student Assistant AI Agent 

Student Assistant AI Agent is a premium, dark-themed AI assistant designed for **Document Intelligence (RAG)** and **Live Web Search**. Built with a focus on modern aesthetics and a smooth user experience, it allows users to upload documents, search the web, and manage their conversation history with a ChatGPT-like interface.

---

## 🚀 Features

### 🧠 Intelligence & RAG
- **Document Intelligence**: Upload PDF, DOCX, or PPTX files to the knowledge base and ask questions about them.
- **Live Web Search**: Retrieve real-time information from the internet for up-to-date insights.
- **Intelligent Routing**: Automatically decides whether to use uploaded documents or perform a web search based on your question.

### 💬 Chat Management
- **ChatGPT-style History**: Conversations are automatically saved and grouped by date (Today, Yesterday, Older).
- **New Chat**: Easily start fresh sessions with a single click.
- **Persistent Sessions**: Pick up right where you left off; your messages are stored on the server.
- **Delete History**: Hover over any past chat to delete it permanently.

### 🔐 Security & Auth
- **Secure Login**: Protected entry with a dedicated login page.
- **Auth Guard**: Automatic redirection to login for unauthenticated users.
- **Session Control**: "Keep me logged in" functionality and a manual logout button.
- **Password Visibility**: Toggle password visibility during login.

---

## 🔍 How it Works

The Student Assistant AI Agent operates using a sophisticated orchestration layer that combines local processing with advanced retrieval techniques:

- **Local LLM Execution**: The system uses **Ollama** to run large language models (like Mistral) locally on your hardware. This ensures that your documents and queries never leave your machine, providing high-level privacy.
- **Orchestration with LangChain**: **LangChain** acts as the "brain" of the application, routing user queries to the appropriate tools—either the document knowledge base or the live web search.
- **Retrieval Augmented Generation (RAG)**:
  - **Ingestion**: Uploaded documents are parsed, split into meaningful chunks, and converted into mathematical representations (embeddings).
  - **Retrieval**: When you ask a question, the agent searches for the most relevant sections of your documents.
  - **Augmentation**: The retrieved context is fed into the LLM alongside your question to provide grounded, factual answers.
- **Dynamic Web Search**: If a query requires real-time data (like current events or stock prices), the agent triggers a web search tool to fetch the latest information before generating a response.

---

## 🛠 Tech Stack

- **Backend**: Python 3.12, FastAPI, Uvicorn
- **AI Orchestration**: LangChain, Ollama (Mistral/Custom models)
- **Frontend**: HTML5, Vanilla CSS3 (Glassmorphism), JavaScript (ES6+)
- **Styling**: Outfit & Inter Fonts, Font Awesome 6.4

---

## ⚙️ Installation & Setup

### 1. Prerequisites
- Python  3.12 installed.
- [Ollama](https://ollama.ai/) installed and running (with the required model pulled, e.g., `mistral`).

### 2. Clone the Repository
```powershell
cd "d:\projects\AI agent LC"
```

### 3. Setup Virtual Environment
```powershell
# Create venv if not exists
python -m venv venv

# Activate venv (Windows)
.\venv\Scripts\Activate.ps1
```

### 4. Install Dependencies
```powershell
pip install -r requirements.txt
```

---

## 🏃 Running the Application

To start the FastAPI server and the AI Agent:

```powershell
.\venv\Scripts\python.exe app.py
```

Once the server is running:
1. Open your browser to **http://localhost:8000**.
2. You will be redirected to the **Login Page**.
3. Enter the default credentials:
   - **Username**: `admin`
   - **Password**: `admin123`

---

## 📂 Project Structure


Student Assistant AI Agent/
├── app/                        # Core AI Logic
│   ├── tools/                  # Custom agent tools
│   ├── vectorstore.py          # RAG vector database logic
│   ├── agent.py                # Agent orchestration
│   ├── llm.py                  # LLM configuration
│   ├── main.py                 # Core logic entry
│   ├── prompts.py              # System & Chat prompts
│   
├── data/                       # Knowledge base (Uploaded documents)
├── history/                    # Persistent chat storage (JSON files)
├── scratch/                    # Temporary/Scratch files
├── static/                     # Frontend Assets
│   ├── index.html              # Main Chat UI
│   ├── login.html              # Authentication Page
│   ├── script.js               # Chat logic & API integration
│   ├── login.js                # Login logic & Token management
│   ├── style.css               # Chat UI styling
│   └── login.css               # Login page styling
├── venv/                       # Python Virtual Environment
├── .gitignore                  # Git exclusion rules
├── app.py                      # Main FastAPI server & Auth endpoints
├── requirements.txt            # Python dependencies
└── README.md                   # Project documentation
