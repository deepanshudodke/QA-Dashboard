# Q&A Dashboard Backend

FastAPI backend for the Q&A Dashboard application.

**Local-Only Mode:** This application runs completely locally by default:
- Uses SQLite database (local file: `qa_dashboard.db`)
- No network calls to external services
- No external API dependencies
- All data stored locally on your machine

## Setup (WSL/Linux)

1. **Create and activate virtual environment:**
```bash
python3 -m venv venv
source venv/bin/activate
```

2. **Install dependencies:**
```bash
# Best method: Use the venv's pip directly (most reliable in WSL)
./venv/bin/pip install -r requirements.txt
# Alternative: Use the venv's python3
./venv/bin/python3 -m pip install -r requirements.txt
```

3. **Create a `.env` file (optional):**
```bash
# The app works with defaults, but you can create .env for custom configuration
# Create .env file manually or copy from .env.example if it exists:
# cp .env.example .env
```

**Note:** The application works with default values in **local-only mode** (no network calls). Create a `.env` file only if you need to customize:
- `SECRET_KEY`: Change to a secure random string (default: "your-secret-key-change-in-production")
- `DATABASE_URL`: Database connection string (default: "sqlite:///./qa_dashboard.db" - **local SQLite file**)
- `OPENAI_API_KEY`: Add if you want to enable RAG suggestions (optional - **disabled by default, no network calls**)
- `WEBHOOK_URL`: Add if you want webhook notifications (optional - **disabled by default, no network calls**)
- `ALGORITHM`: JWT algorithm (default: "HS256")
- `ACCESS_TOKEN_EXPIRE_MINUTES`: Token expiration (default: 30)

4. **Run the server:**
```bash
# Recommended: Use python module (handles reloader subprocess correctly)
./venv/bin/python3 -m uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
# Alternative: Direct uvicorn (may have issues with reloader subprocess)
./venv/bin/uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

The API will be available at `http://localhost:8000`

API documentation: `http://localhost:8000/docs`

## Quick Start Script

You can also use the provided shell script:
```bash
source activate_venv.sh
./venv/bin/pip install -r requirements.txt
./venv/bin/python3 -m uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

## Default Admin User

- Username: `admin`
- Password: `admin123`

## API Endpoints

### Authentication
- `POST /api/register` - Register a new user
- `POST /api/login` - Login (returns JWT token)
- `GET /api/me` - Get current user info

### Questions
- `POST /api/questions` - Submit a new question
- `GET /api/questions` - Get all questions
- `PUT /api/questions/{id}` - Update question status (admin only)
- `POST /api/questions/{id}/escalate` - Escalate a question
- `GET /api/questions/{id}/suggest` - Get AI suggestion for answer

### Answers
- `POST /api/answers` - Submit an answer
- `GET /api/questions/{id}/answers` - Get answers for a question

### WebSocket
- `WS /ws` - Real-time updates connection

## Troubleshooting (WSL)

### Error: "externally-managed-environment"

If you get this error, it means pip is using the system Python instead of your virtual environment, even if you see `(venv)` in your prompt. Solutions:

**Solution 1: Use the venv's pip directly (Most Reliable)**
```bash
# This always works, even if venv activation seems broken
./venv/bin/pip install -r requirements.txt
```

**Solution 2: Use the venv's python3 directly**
```bash
./venv/bin/python3 -m pip install -r requirements.txt
```

**Solution 3: Verify and fix venv activation**
```bash
# Check which pip is being used
which pip
# If it shows /usr/bin/pip instead of .../venv/bin/pip, reactivate:
source venv/bin/activate
# Then verify again
which pip
# Should show: .../backend/venv/bin/pip
```

**Solution 4: Recreate the virtual environment**
```bash
# Remove old venv
rm -rf venv
# Create new venv
python3 -m venv venv
# Use venv's pip directly (no activation needed)
./venv/bin/pip install -r requirements.txt
```

### Error: "Command 'python' not found"

In WSL, the `python` command may not be available. Always use `python3`:
```bash
python3 -m pip install -r requirements.txt
python3 -m venv venv
```

### Error: "Command 'uvicorn' not found" or "ModuleNotFoundError" with reloader

Use the python module approach (recommended):
```bash
./venv/bin/python3 -m uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

This ensures the reloader subprocess uses the correct Python interpreter from your venv.

### Error: "ModuleNotFoundError: No module named 'fastapi'"

You need to install dependencies first:
```bash
./venv/bin/pip install -r requirements.txt
```

Then try running the server again.

### Verify Virtual Environment is Active

Check that your prompt shows `(venv)` and verify pip location:
```bash
which pip
# Should output: /mnt/c/Users/.../backend/venv/bin/pip
```


