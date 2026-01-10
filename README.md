# 🔬 AI Research Generator

> **Automated Research Paper Generation System** powered by LangGraph, RAG, and Multiple LLM Providers

## 📋 Table of Contents

- [Overview](#overview)
- [Features](#features)
- [System Architecture](#system-architecture)
- [Tech Stack](#tech-stack)
- [Prerequisites](#prerequisites)
- [Installation](#installation)
- [Configuration](#configuration)
- [Usage](#usage)
- [API Documentation](#api-documentation)
- [Project Structure](#project-structure)
- [How It Works](#how-it-works)
- [Troubleshooting](#troubleshooting)
- [Contributing](#contributing)
- [License](#license)

---

## 🎯 Overview

AI Research Generator is a full-stack application that **automatically generates comprehensive research papers** on any topic. The system uses a multi-agent LangGraph workflow to:

1. **Formulate** search queries from your research topic
2. **Search** the web using Tavily API
3. **Verify** sources for credibility and contradictions
4. **Generate** Introduction, Abstract, Body sections, Methodology, Discussion, Limitations, and Conclusion
5. **Cite** all sources in a structured format

Perfect for researchers, students, and professionals who need comprehensive literature reviews or topic overviews.

---

## ✨ Features

### Core Capabilities
- ✅ **Automated Research Pipeline**: From topic → complete research paper in 10-30 minutes
- ✅ **Multi-LLM Integration**: Uses GPT-OSS-120B via OpenRouter, Clarifai, and Cerebras
- ✅ **Smart Source Verification**: Checks credibility, identifies contradictions, categorizes sources
- ✅ **Citation Management**: Automatic citation generation with source tracking
- ✅ **Async Generation**: Background processing with status tracking
- ✅ **Research History**: SQLite database stores all past researches

### User Interface
- 🎨 **Modern React UI**: Built with shadcn/ui components
- 📱 **Responsive Design**: Works on desktop, tablet, and mobile
- ✏️ **Markdown Editor**: Edit generated content with live preview
- 🔄 **Real-time Status**: Track generation progress
- 💾 **Auto-save**: Updates saved automatically

---

## 🏗️ System Architecture

```
┌─────────────────┐         ┌──────────────────────┐
│   React Client  │◄────────►│   Flask Backend      │
│   (Frontend)    │   HTTP   │   (API Server)       │
└─────────────────┘          └──────────┬───────────┘
                                        │
                             ┌──────────▼──────────┐
                             │  LangGraph Workflow │
                             │  ┌───────────────┐  │
                             │  │ Query Form.   │  │
                             │  └───────┬───────┘  │
                             │  ┌───────▼───────┐  │
                             │  │ Introduction  │  │
                             │  └───────┬───────┘  │
                             │  ┌───────▼───────┐  │
                             │  │ Web Search    │──┼──► Tavily API
                             │  └───────┬───────┘  │
                             │  ┌───────▼───────┐  │
                             │  │ Verification  │  │
                             │  └───────┬───────┘  │
                             │  ┌───────▼───────┐  │
                             │  │ Body Gen.     │  │
                             │  └───────┬───────┘  │
                             │  ┌───────▼───────┐  │
                             │  │ Summarization │  │
                             │  └───────┬───────┘  │
                             │  ┌───────▼───────┐  │
                             │  │ Rest of Body  │  │
                             │  └───────┬───────┘  │
                             │  ┌───────▼───────┐  │
                             │  │ Generate MD   │  │
                             │  └───────────────┘  │
                             └─────────────────────┘
                                        │
                             ┌──────────▼──────────┐
                             │   SQLite Database   │
                             │  ┌───────────────┐  │
                             │  │  researches   │  │
                             │  │  checkpoints  │  │
                             │  └───────────────┘  │
                             └─────────────────────┘
```

---

## 🛠️ Tech Stack

### Backend
- **Framework**: Flask 3.0+
- **Workflow Engine**: LangGraph
- **LLM Integration**: LangChain (OpenAI-compatible endpoints)
- **Web Search**: Tavily API
- **Database**: SQLite with SqliteSaver checkpointer
- **Data Validation**: Pydantic

### Frontend
- **Framework**: React 18+ with TypeScript
- **Build Tool**: Vite
- **UI Library**: shadcn/ui (Radix UI + Tailwind CSS)
- **State Management**: React Query (TanStack Query)
- **Routing**: React Router v6
- **Markdown**: React Markdown with syntax highlighting

### LLM Providers
| Provider | Model | Purpose | Cost |
|----------|-------|---------|------|
| OpenRouter | GPT-OSS-120B | Summarization | Free tier |
| Clarifai | GPT-OSS-120B | Main generation | Free tier |
| Cerebras | GPT-OSS-120B | Body paragraphs | Free tier |

---

## 📦 Prerequisites

### System Requirements
- **Python**: 3.9 or higher
- **Node.js**: 18.0 or higher
- **npm**: 9.0 or higher
- **RAM**: Minimum 4GB (8GB recommended)
- **Storage**: 500MB free space

### API Keys Required
You'll need the following API keys (all have free tiers):

1. **OpenRouter API Key** - [Get it here](https://openrouter.ai/)
2. **Clarifai API Key** - [Get it here](https://clarifai.com/)
3. **Cerebras API Key** - [Get it here](https://cerebras.ai/)
4. **Tavily API Key** - [Get it here](https://tavily.com/)

---

## 🚀 Installation

### 1. Clone the Repository

```bash
git clone https://github.com/yourusername/ai-research-generator.git
cd ai-research-generator
```

### 2. Backend Setup

```bash
# Navigate to backend directory (if separate) or stay in root
cd backend  # Skip if app.py is in root

# Create virtual environment
python -m venv venv

# Activate virtual environment
# On Windows:
venv\Scripts\activate
# On macOS/Linux:
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt
```

**Create `requirements.txt`** (if not present):
```txt
flask==3.0.0
flask-cors==4.0.0
langchain==0.1.0
langchain-openai==0.0.5
langchain-core==0.1.10
langchain-tavily==0.0.1
langgraph==0.0.20
pydantic==2.5.0
sqlite3  # Built-in with Python
```

### 3. Frontend Setup

```bash
# Navigate to frontend directory
cd ../frontend  # Adjust path as needed

# Install dependencies
npm install

# Or using yarn
yarn install
```

---

## ⚙️ Configuration

### Backend Configuration

**Option A: Environment Variables (Recommended)**

Create `.env` file in the backend directory:

```bash
# .env
OPENROUTER_API_KEY=sk-or-v1-your-key-here
CLARIFAI_API_KEY=your-clarifai-key-here
CEREBRAS_API_KEY=csk-your-cerebras-key-here
TAVILY_API_KEY=tvly-your-tavily-key-here
FLASK_ENV=development
FLASK_DEBUG=True
```

Update `app.py` to read from environment:

```python
import os
from dotenv import load_dotenv

load_dotenv()

groq_llm = ChatOpenAI(
    model="openai/gpt-oss-120b:free",
    api_key=os.getenv("OPENROUTER_API_KEY"),
    # ... rest of config
)

# Repeat for other LLMs and Tavily
```

**Option B: Direct Configuration (Current)**

Edit the API keys directly in `app.py` (lines 20-40):

```python
groq_llm = ChatOpenAI(
    api_key="YOUR_OPENROUTER_KEY",
    # ...
)

clar_llm = ChatOpenAI(
    api_key="YOUR_CLARIFAI_KEY",
    # ...
)

cere_llm = ChatOpenAI(
    api_key="YOUR_CEREBRAS_KEY",
    # ...
)

tavily = TavilySearch(tavily_api_key="YOUR_TAVILY_KEY")
```

### Frontend Configuration

**Update API Base URL** (if needed)

In `src/lib/api.ts`:

```typescript
const API_BASE_URL = '/api';  // Uses Vite proxy
// OR
const API_BASE_URL = 'http://localhost:5000/api';  // Direct connection
```

If using proxy (recommended), verify `vite.config.ts`:

```typescript
export default defineConfig({
  server: {
    proxy: {
      '/api': {
        target: 'http://localhost:5000',
        changeOrigin: true,
      },
    },
  },
})
```

---

## 🎮 Usage

### Starting the Application

#### 1. Start Backend Server

```bash
# In backend directory with venv activated
python app.py

# You should see:
# 🚀 Research Generator Backend Starting...
# 📊 API Endpoints:
#    GET  /api/researches - Get all researches
#    GET  /api/research/<thread_id> - Get specific research
#    PUT  /api/research/<thread_id> - Update research
#    POST /api/research/generate - Generate new research
#    GET  /health - Health check
# 
# 🔥 Server running on http://localhost:5000
```

#### 2. Start Frontend Development Server

```bash
# In frontend directory
npm run dev

# You should see:
#   VITE v5.x.x  ready in XXX ms
#
#   ➜  Local:   http://localhost:5173/
#   ➜  Network: use --host to expose
```

#### 3. Access the Application

Open your browser and navigate to:
```
http://localhost:5173
```

### Generating Your First Research

1. **Click "New Research"** button in the sidebar
2. **Enter a topic**, e.g., "Quantum Computing Applications"
3. **Click "Generate Research"**
4. **Wait 10-30 minutes** for completion (you can close the tab and return later)
5. **View and edit** the generated research in the editor

### Status Indicators

- 🟡 **Generating**: Research is being created (10-30 min)
- 🟢 **Completed**: Research ready to view/edit
- 🔴 **Failed**: Generation encountered an error

---

## 📡 API Documentation

### Base URL
```
http://localhost:5000/api
```

### Endpoints

#### 1. Get All Researches
```http
GET /api/researches
```

**Response**:
```json
[
  {
    "thread_id": 1,
    "topic": "Quantum Computing",
    "created_at": "2025-01-10T14:30:00",
    "status": "completed"
  }
]
```

#### 2. Get Specific Research
```http
GET /api/research/{thread_id}
```

**Response**:
```json
{
  "topic": "Quantum Computing",
  "content": "# Quantum Computing\n\n## Introduction\n...",
  "created_at": "2025-01-10T14:30:00",
  "status": "completed"
}
```

#### 3. Update Research Content
```http
PUT /api/research/{thread_id}
Content-Type: application/json

{
  "content": "# Updated content..."
}
```

**Response**:
```json
{
  "success": true,
  "thread_id": 1
}
```

#### 4. Generate New Research
```http
POST /api/research/generate
Content-Type: application/json

{
  "topic": "Artificial Intelligence in Healthcare"
}
```

**Response**:
```json
{
  "success": true,
  "thread_id": 2,
  "message": "Research generation started",
  "status": "generating"
}
```

#### 5. Health Check
```http
GET /health
```

**Response**:
```json
{
  "status": "healthy"
}
```

---

## 📁 Project Structure

```
ai-research-generator/
├── backend/
│   ├── app.py                    # Main Flask application
│   ├── toon_format.py           # Text encoding utility
│   ├── requirements.txt         # Python dependencies
│   ├── checkpt.sqlite          # Database (auto-created)
│   └── .env                    # Environment variables
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── ui/            # shadcn/ui components
│   │   │   ├── ResearchSidebar.tsx
│   │   │   ├── ResearchEditor.tsx
│   │   │   └── NewResearchModal.tsx
│   │   ├── hooks/
│   │   │   ├── useResearches.ts
│   │   │   └── use-toast.ts
│   │   ├── lib/
│   │   │   ├── api.ts         # API client
│   │   │   └── utils.ts       # Utilities
│   │   ├── pages/
│   │   │   ├── Index.tsx      # Main page
│   │   │   └── NotFound.tsx
│   │   ├── App.tsx
│   │   ├── main.tsx
│   │   └── index.css
│   ├── public/
│   ├── index.html
│   ├── package.json
│   ├── vite.config.ts
│   ├── tsconfig.json
│   └── tailwind.config.ts
│
├── README.md
└── LICENSE
```

---

## 🔍 How It Works

### Research Generation Pipeline

```mermaid
graph TD
    A[User Enters Topic] --> B[Query Formulation]
    B --> C[Generate 20 Search Queries]
    C --> D[Write Introduction]
    D --> E[Write Abstract]
    E --> F[Tavily Web Search]
    F --> G{For Each Query}
    G --> H[Verify Sources]
    H --> I[Check Credibility]
    I --> J[Identify Contradictions]
    J --> K[Generate Body Paragraph]
    K --> L{More Queries?}
    L -->|Yes| G
    L -->|No| M[Summarize All Sections]
    M --> N[Generate Methodology]
    N --> O[Generate Discussion]
    O --> P[Generate Limitations]
    P --> Q[Generate Conclusion]
    Q --> R[Compile Citations]
    R --> S[Save to Database]
    S --> T[Return Markdown]
```

### LangGraph Workflow

The system uses a **state machine** architecture:

1. **Query_formulation**: Breaks topic into 20 sub-queries
2. **Introduction**: Generates intro using sub-queries
3. **Abstraction**: Creates abstract
4. **Search**: Performs web search for all queries (Tavily API)
5. **Body**: For each query:
   - Verifies sources (credibility, contradictions)
   - Generates 2-3 paragraphs with citations
   - Waits 70s between queries (rate limiting)
6. **Summarization**: Condenses all body sections
7. **Rest_of_body**: Generates Methodology, Discussion, Limitations, Conclusion
8. **Generate**: Compiles everything into Markdown with citations

### Source Verification

Each source is analyzed for:
- **Credibility**: High/Mid/Low based on source type
- **Source Type**: Academic, News, Government, Blog, Document
- **Main Claims**: 3-5 key factual assertions
- **Contradictions**: Conflicts with other sources

---

## 🐛 Troubleshooting

### Backend Issues

**Problem**: `ModuleNotFoundError: No module named 'flask'`
```bash
# Solution: Activate venv and install dependencies
source venv/bin/activate  # or venv\Scripts\activate on Windows
pip install -r requirements.txt
```

**Problem**: `API key error` or `401 Unauthorized`
```bash
# Solution: Check your API keys in app.py or .env
# Verify keys are valid at provider websites
```

**Problem**: Database locked errors
```bash
# Solution: The app uses check_same_thread=False
# If issues persist, delete checkpt.sqlite and restart
rm checkpt.sqlite
python app.py
```

**Problem**: `Address already in use` (Port 5000)
```bash
# Solution: Kill process on port 5000
# On macOS/Linux:
lsof -ti:5000 | xargs kill -9
# On Windows:
netstat -ano | findstr :5000
taskkill /PID <PID> /F
```

### Frontend Issues

**Problem**: `Cannot find module '@/components/...'`
```bash
# Solution: Check tsconfig.json has correct paths
{
  "compilerOptions": {
    "paths": {
      "@/*": ["./src/*"]
    }
  }
}
```

**Problem**: CORS errors in console
```bash
# Solution: Ensure Flask has CORS enabled
# In app.py:
from flask_cors import CORS
CORS(app)
```

**Problem**: `Failed to fetch` errors
```bash
# Solution 1: Check backend is running on port 5000
# Solution 2: Verify vite.config.ts proxy settings
# Solution 3: Try direct API_BASE_URL instead of proxy
```

### Generation Issues

**Problem**: Research stuck at "generating" forever
```bash
# Check backend logs for errors
# Common causes:
# - Rate limiting (70s delays are normal)
# - API quota exceeded
# - Network timeout
```

**Problem**: Empty or incomplete research
```bash
# Check:
# 1. Tavily API has results for your topic
# 2. LLM APIs are responding (check logs)
# 3. Database has write permissions
```

---

## 🤝 Contributing

We welcome contributions! Here's how:

### Feature Requests

1. Open an issue with `[Feature Request]` prefix
2. Describe the feature and use case
3. Explain why it would be valuable

### Pull Requests

1. Fork the repository
2. Create feature branch: `git checkout -b feature/amazing-feature`
3. Make your changes
4. Add tests if applicable
5. Commit: `git commit -m 'Add amazing feature'`
6. Push: `git push origin feature/amazing-feature`
7. Open Pull Request

### Development Guidelines

- **Code Style**: Follow PEP 8 (Python) and ESLint rules (TypeScript)
- **Commits**: Use conventional commits format
- **Testing**: Add unit tests for new features
- **Documentation**: Update README for new features

---

## 🙏 Acknowledgments

- **LangChain** - LLM orchestration framework
- **LangGraph** - State machine workflow engine
- **Tavily** - Web search API
- **shadcn/ui** - Beautiful UI components
- **OpenRouter, Clarifai, Cerebras** - LLM API providers

