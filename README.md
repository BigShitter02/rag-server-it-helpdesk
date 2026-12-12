# RAG Server IT Helpdesk

**AI-Powered IT Helpdesk Assistant using Retrieval-Augmented Generation (RAG)**

RAG Server IT Helpdesk is an AI-powered IT support application designed to help users resolve common IT issues using internal Standard Operating Procedure (SOP) documents.

The application uses Retrieval-Augmented Generation (RAG) to retrieve relevant information from a knowledge base before generating answers with Google Gemini. It also includes an admin dashboard, ticket management, JWT authentication, and Telegram Bot integration.

## Key Features

- **RAG-based Question Answering:** Answers IT support questions using relevant internal knowledge base documents.
- **Source-grounded Responses:** Retrieves relevant document content to support generated answers.
- **Hallucination Control:** Politely declines questions when the required information is unavailable in the knowledge base.
- **Ticket Management:** Creates and manages IT support tickets.
- **Admin Authentication:** Secure admin login using JWT and password hashing.
- **Admin Dashboard:** Displays ticket statistics, ticket lists, and ticket management controls.
- **Telegram Bot Integration:** Allows users to ask IT support questions and submit tickets through Telegram.
- **Vector Search:** Uses ChromaDB to store and retrieve document embeddings.

## Technology Stack

| Component | Technology |
|---|---|
| Backend | Python, FastAPI |
| AI Model | Google Gemini |
| Embedding | Gemini Embeddings |
| Vector Database | ChromaDB |
| Relational Database | SQLite, SQLAlchemy |
| Authentication | JWT, pwdlib |
| Frontend | HTML, CSS, JavaScript |
| Bot Integration | Python Telegram Bot |

## System Architecture

1. User submits an IT support question through the web dashboard or Telegram.
2. FastAPI receives the request.
3. The retrieval component searches the ChromaDB knowledge base.
4. Relevant document chunks are passed to the Gemini model.
5. Gemini generates an answer grounded in the retrieved context.
6. The application returns the answer to the user.
7. If the issue cannot be resolved using available documentation, the user can submit a helpdesk ticket.

## Project Structure

```text
rag-server-it-helpdesk/
├── backend/
│   ├── auth.py
│   ├── create_admin.py
│   ├── database.py
│   ├── document_loader.py
│   ├── embedding.py
│   ├── main.py
│   ├── models.py
│   ├── rag.py
│   ├── retriever.py
│   ├── telegram_bot.py
│   ├── vector_store.py
│   ├── frontend/
│   │   ├── index.html
│   │   ├── script.js
│   │   └── style.css
│   └── knowledge_base/
├── knowledge_base/
├── .env.example
├── .gitignore
├── requirements.txt
└── README.md
```

## Requirements

- Python 3.12 or newer (Python version compatibility depends on installed packages).
- Google Gemini API key.
- Telegram Bot token (optional, for Telegram integration).

## Installation

### 1. Clone the repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
cd rag-server-it-helpdesk
```

### 2. Create a virtual environment

```bash
python -m venv venv
```

Activate it on Windows PowerShell:

```powershell
.\venv\Scripts\Activate.ps1
```

### 3. Install dependencies

```bash
python -m pip install -r requirements.txt
```

### 4. Configure environment variables

Copy `.env.example` to `.env` and fill in your own credentials.

```env
GEMINI_API_KEY=your_gemini_api_key
TELEGRAM_BOT_TOKEN=your_telegram_bot_token
JWT_SECRET_KEY=your_random_secret
JWT_ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=60
```

Never commit your real `.env` file or expose API keys and bot tokens.

### 5. Prepare the knowledge base

Place your IT SOP documents in the knowledge base directory used by the document loader.

Generate and store embeddings:

```bash
python -m backend.embedding
```

### 6. Start the API server

```bash
python -m uvicorn backend.main:app --reload
```

Open the application:

- Dashboard: http://127.0.0.1:8000/
- API documentation: http://127.0.0.1:8000/docs
- Health check: http://127.0.0.1:8000/health

### 7. Create an administrator account

```bash
python -m backend.create_admin
```

Follow the prompts to create the admin account.

### 8. Start the Telegram bot (optional)

Open another terminal, activate the virtual environment, and run:

```bash
python -m backend.telegram_bot
```

## Security Notes

- Credentials must be stored in environment variables.
- Admin-only ticket endpoints require authentication.
- Passwords are stored as hashes.
- The `.env` file and local databases must not be published.
- Replace development settings before deploying to a public production environment.

## Current Project Status

The application has been implemented and tested locally, including:

- FastAPI backend.
- Gemini-powered RAG pipeline.
- ChromaDB vector retrieval.
- Ticket creation and management.
- JWT-based admin authentication.
- Admin dashboard.
- Telegram Bot integration.

## Future Improvements

- Document management interface.
- Production deployment.
- Automated testing.
- Enhanced monitoring and logging.

## Author

**Raymondo**

IT Support | Generative AI Engineering

GitHub: Add your GitHub profile URL here