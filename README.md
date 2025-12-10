# Q&A Dashboard

A real-time Q&A dashboard application built with FastAPI (backend) and Next.js (frontend), featuring WebSocket support for live updates, authentication, and admin controls.

## Features

- **Real-time Updates**: WebSocket integration for live question and answer updates
- **Authentication**: User registration and login with JWT tokens
- **Role-based Access**: Guest users can view/post/answer, admins can mark questions as answered
- **Question Management**:
  - Submit questions with validation
  - Escalate questions (moves to top)
  - Mark questions as answered (admin only)
  - View questions ordered by escalation status and timestamp
- **Answer System**: Users can answer questions in real-time
- **AI Suggestions**: Optional RAG integration for auto-suggesting answers
- **Webhooks**: Optional webhook notifications when questions are answered

## Tech Stack

### Backend

- **FastAPI**: Modern Python web framework
- **SQLAlchemy**: ORM for database operations
- **SQLite**: Database (can be switched to PostgreSQL/MySQL)
- **WebSockets**: Real-time communication
- **JWT**: Authentication tokens
- **Langchain**: Optional RAG integration

### Frontend

- **Next.js 14**: React framework with App Router
- **TypeScript**: Type-safe development
- **Axios**: HTTP client
- **WebSocket Client**: Real-time updates

## Project Structure

```
.
├── backend/
│   ├── app/
│   │   ├── __init__.py
│   │   ├── main.py          # FastAPI application
│   │   ├── database.py       # Database setup
│   │   ├── models.py         # SQLAlchemy models
│   │   ├── schemas.py        # Pydantic schemas
│   │   ├── auth.py           # Authentication logic
│   │   ├── websocket_manager.py  # WebSocket manager
│   │   ├── webhook_service.py    # Webhook service
│   │   └── rag_service.py         # RAG/AI service
│   ├── requirements.txt
│   └── README.md
├── frontend/
│   ├── app/
│   │   ├── layout.tsx
│   │   ├── page.tsx          # Home page
│   │   ├── login/
│   │   ├── register/
│   │   └── forum/            # Main Q&A page
│   ├── lib/
│   │   ├── api.ts            # API client
│   │   └── websocket.ts      # WebSocket client
│   ├── package.json
│   └── README.md
└── README.md

```

## Setup Instructions

### Backend Setup

1. Navigate to the backend directory:

```bash
cd backend
```

2. Create a virtual environment (recommended):

```bash
python -m venv venv
source venv/bin/activate  # On Windows CMD: venv\Scripts\activate.bat
# On Windows PowerShell: venv\Scripts\Activate.ps1
# If PowerShell error, run: Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
```

3. Install dependencies:

```bash
pip install -r requirements.txt
```

4. Create a `.env` file:

```bash
cp .env.example .env
```

5. Update `.env` with your configuration (optional):

- `SECRET_KEY`: Change to a secure random string
- `OPENAI_API_KEY`: Add if you want to enable RAG suggestions
- `WEBHOOK_URL`: Add if you want webhook notifications

6. Run the server:

```bash
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

The API will be available at `http://localhost:8000`
API documentation: `http://localhost:8000/docs`

### Frontend Setup

1. Navigate to the frontend directory:

```bash
cd frontend
```

2. Install dependencies:

```bash
npm install
```

3. Create a `.env.local` file:

```bash
cp .env.local.example .env.local
```

4. Run the development server:

```bash
npm run dev
```

The app will be available at `http://localhost:3000`

## Default Credentials

- **Admin User**:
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

## Database Schema

### Users Table

- `user_id` (PK)
- `username`
- `email`
- `password` (hashed)
- `is_admin` (0 = guest, 1 = admin)
- `created_at`

### Questions Table

- `question_id` (PK)
- `user_id` (FK, nullable for guests)
- `message`
- `status` (Pending, Escalated, Answered)
- `created_at`
- `updated_at`

### Answers Table

- `answer_id` (PK)
- `question_id` (FK)
- `user_id` (FK, nullable for guests)
- `message`
- `created_at`

## Features in Detail

### Real-time Updates

- WebSocket connection established on forum page load
- New questions appear instantly for all connected clients
- Question status updates broadcast to all clients
- New answers appear in real-time

### Form Validation

- Client-side validation using JavaScript
- Server-side validation using Pydantic
- AJAX requests (via axios) for form submission
- Error messages displayed to users

### Escalation System

- Any user can escalate a question
- Escalated questions automatically move to the top of the list
- Questions are sorted: Escalated first, then by timestamp (newest first)

### Admin Features

- Only logged-in admin users can mark questions as answered
- Admin users receive notifications when new questions arrive (via WebSocket)
- Admin status checked on backend for security

### AI Suggestions (Bonus)

- Optional RAG integration using Langchain
- Mock implementation included (configure OPENAI_API_KEY for real integration)
- Accessible via "Get AI Suggestion" button on each question

### Webhooks (Bonus)

- Optional webhook notifications when questions are answered
- Configure `WEBHOOK_URL` in backend `.env` file
- Payload includes question ID, message, and status

## Deployment

### Backend (AWS/Local)

- Can be deployed to AWS EC2, ECS, or Lambda
- Update CORS settings in `main.py` for production
- Use environment variables for configuration
- Switch to PostgreSQL/MySQL for production database

### Frontend

- Can be deployed to Vercel, Netlify, or AWS
- Update API URLs in `.env.local` for production
- Build command: `npm run build`
- Start command: `npm start`

## Development

### Running Tests

- Backend: Add pytest tests in `backend/tests/`
- Frontend: Add Jest/React Testing Library tests

### Code Quality

- Backend: Use `black` and `flake8` for Python
- Frontend: Use ESLint (included in Next.js)

## License

MIT License

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Submit a pull request

## Support

For issues and questions, please open an issue on GitHub.
