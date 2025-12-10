# Quick Setup Guide

## Prerequisites

- Python 3.8+ installed
- Node.js 18+ and npm installed
- Git installed

## Step-by-Step Setup

### 1. Clone the Repository

```bash
git clone <your-repo-url>
cd Auth
```

### 2. Backend Setup

```bash
# Navigate to backend
cd backend

# Create virtual environment (recommended)
python -m venv venv

# Activate virtual environment
# IMPORTANT: The structure depends on how venv was created!

# If venv was created with Git Bash/MSYS2 (has 'bin' folder):
source venv/bin/activate

# If venv was created with Windows CMD/PowerShell (has 'Scripts' folder):
# On Windows (Command Prompt):
venv\Scripts\activate.bat

# On Windows (PowerShell):
.\venv\Scripts\Activate.ps1
# Or if you get execution policy error:
Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
# Then: .\venv\Scripts\Activate.ps1

# On macOS/Linux:
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Create .env file (copy from example if available, or create manually)
# Add these variables:
# DATABASE_URL=sqlite:///./qa_dashboard.db
# SECRET_KEY=your-secret-key-here
# ALGORITHM=HS256
# ACCESS_TOKEN_EXPIRE_MINUTES=30

# Run the server
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

Backend will be running at `http://localhost:8000`

### 3. Frontend Setup

Open a new terminal:

```bash
# Navigate to frontend
cd frontend

# Install dependencies
npm install

# Create .env.local file
# Add these variables:
# NEXT_PUBLIC_API_URL=http://localhost:8000
# NEXT_PUBLIC_WS_URL=ws://localhost:8000/ws

# Run the development server
npm run dev
```

Frontend will be running at `http://localhost:3000`

### 4. Access the Application

1. Open your browser and go to `http://localhost:3000`
2. You can:
   - Register a new account
   - Login with default admin credentials (admin/admin123)
   - View the forum as a guest
   - Submit questions and answers
   - Escalate questions
   - Mark questions as answered (admin only)

## Default Admin Credentials

- Username: `admin`
- Password: `admin123`

## Troubleshooting

### Backend Issues

- **Port already in use**: Change the port in the uvicorn command
- **Database errors**: Delete `qa_dashboard.db` and restart the server
- **Import errors**: Make sure you're in the virtual environment and all dependencies are installed

### Frontend Issues

- **API connection errors**: Check that backend is running on port 8000
- **WebSocket errors**: Verify `NEXT_PUBLIC_WS_URL` in `.env.local`
- **Build errors**: Delete `node_modules` and `.next` folder, then run `npm install` again

## Testing the Features

1. **Real-time Updates**: Open the forum in two browser windows. Submit a question in one window and see it appear in the other.

2. **Form Validation**: Try submitting an empty question to see validation in action.

3. **Admin Features**: Login as admin and try marking a question as answered.

4. **Escalation**: Click "Escalate" on any question and see it move to the top.

5. **AI Suggestions**: Click "Get AI Suggestion" on any question (mock response if OpenAI API key not configured).

## Production Deployment

### Backend (AWS)

1. Set up an EC2 instance or use AWS Lambda
2. Install dependencies
3. Set environment variables
4. Use a production database (PostgreSQL/MySQL)
5. Update CORS settings in `main.py`

### Frontend

1. Build the application: `npm run build`
2. Deploy to Vercel, Netlify, or AWS
3. Update API URLs in environment variables

## Next Steps

- Configure OpenAI API key for real RAG suggestions
- Set up webhook URL for notifications
- Customize the UI/UX
- Add more features!
