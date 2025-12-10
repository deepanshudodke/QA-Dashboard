from fastapi import FastAPI, Depends, HTTPException, status, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session
from sqlalchemy import desc, or_
from typing import List, Optional
from datetime import timedelta
import json
import asyncio

from app.database import get_db, init_db
from app.models import User, Question, Answer, QuestionStatus
from app.schemas import (
    UserCreate, UserResponse, UserLogin, Token,
    QuestionCreate, QuestionResponse, QuestionUpdate,
    AnswerCreate, AnswerResponse
)
from app.auth import (
    authenticate_user, get_current_user, get_current_admin_user, get_current_user_optional,
    create_access_token, get_password_hash, get_user_by_username
)
from app.websocket_manager import manager
from app.webhook_service import send_webhook
from app.rag_service import rag_service

app = FastAPI(title="Q&A Dashboard API", version="1.0.0")

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:3001"],  # Next.js default ports
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize database on startup
@app.on_event("startup")
async def startup_event():
    init_db()
    # Create a default admin user if none exists
    db = next(get_db())
    admin = db.query(User).filter(User.is_admin == 1).first()
    if not admin:
        admin_user = User(
            username="admin",
            email="admin@example.com",
            password=get_password_hash("admin123"),
            is_admin=1
        )
        db.add(admin_user)
        db.commit()
    db.close()

# Authentication endpoints
@app.post("/api/register", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
def register(user: UserCreate, db: Session = Depends(get_db)):
    # Check if user exists
    if get_user_by_username(db, user.username):
        raise HTTPException(status_code=400, detail="Username already registered")
    
    db_user = db.query(User).filter(User.email == user.email).first()
    if db_user:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    # Create new user
    hashed_password = get_password_hash(user.password)
    db_user = User(
        username=user.username,
        email=user.email,
        password=hashed_password,
        is_admin=0
    )
    db.add(db_user)
    db.commit()
    db.refresh(db_user)
    return db_user

@app.post("/api/login", response_model=Token)
def login(form_data: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)):
    user = authenticate_user(db, form_data.username, form_data.password)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect username or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    access_token_expires = timedelta(minutes=30)
    access_token = create_access_token(
        data={"sub": user.username}, expires_delta=access_token_expires
    )
    return {"access_token": access_token, "token_type": "bearer"}

@app.get("/api/me", response_model=UserResponse)
def read_users_me(current_user: User = Depends(get_current_user)):
    return current_user

# Question endpoints
@app.post("/api/questions", response_model=QuestionResponse, status_code=status.HTTP_201_CREATED)
def create_question(
    question: QuestionCreate,
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_current_user_optional)
):
    db_question = Question(
        message=question.message,
        user_id=current_user.user_id if current_user else None,
        status=QuestionStatus.PENDING
    )
    db.add(db_question)
    db.commit()
    db.refresh(db_question)
    
    # Broadcast new question via WebSocket
    question_data = {
        "type": "new_question",
        "question": {
            "question_id": db_question.question_id,
            "user_id": db_question.user_id,
            "message": db_question.message,
            "status": db_question.status.value,
            "created_at": db_question.created_at.isoformat(),
            "updated_at": db_question.updated_at.isoformat(),
            "username": current_user.username if current_user else None
        }
    }
    asyncio.create_task(manager.broadcast(question_data))
    
    return db_question

@app.get("/api/questions", response_model=List[QuestionResponse])
def get_questions(db: Session = Depends(get_db)):
    # Get all questions, ordered by: escalated first, then by timestamp (newest first)
    questions = db.query(Question).order_by(
        desc(Question.status == QuestionStatus.ESCALATED),
        desc(Question.created_at)
    ).all()
    
    # Add username to each question
    result = []
    for q in questions:
        q_dict = {
            "question_id": q.question_id,
            "user_id": q.user_id,
            "message": q.message,
            "status": q.status,
            "created_at": q.created_at,
            "updated_at": q.updated_at,
            "username": q.user.username if q.user else None
        }
        result.append(QuestionResponse(**q_dict))
    
    return result

@app.put("/api/questions/{question_id}", response_model=QuestionResponse)
def update_question(
    question_id: int,
    question_update: QuestionUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_admin_user)
):
    db_question = db.query(Question).filter(Question.question_id == question_id).first()
    if not db_question:
        raise HTTPException(status_code=404, detail="Question not found")
    
    old_status = db_question.status
    db_question.status = question_update.status
    db.commit()
    db.refresh(db_question)
    
    # Send webhook if question was answered
    if question_update.status == QuestionStatus.ANSWERED:
        asyncio.create_task(send_webhook(
            db_question.question_id,
            db_question.message,
            question_update.status.value
        ))
    
    # Broadcast update via WebSocket
    question_data = {
        "type": "question_updated",
        "question": {
            "question_id": db_question.question_id,
            "user_id": db_question.user_id,
            "message": db_question.message,
            "status": db_question.status.value,
            "created_at": db_question.created_at.isoformat(),
            "updated_at": db_question.updated_at.isoformat(),
            "username": db_question.user.username if db_question.user else None
        }
    }
    asyncio.create_task(manager.broadcast(question_data))
    
    return db_question

@app.post("/api/questions/{question_id}/escalate", response_model=QuestionResponse)
def escalate_question(
    question_id: int,
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_current_user_optional)
):
    db_question = db.query(Question).filter(Question.question_id == question_id).first()
    if not db_question:
        raise HTTPException(status_code=404, detail="Question not found")
    
    db_question.status = QuestionStatus.ESCALATED
    db.commit()
    db.refresh(db_question)
    
    # Broadcast update via WebSocket
    question_data = {
        "type": "question_updated",
        "question": {
            "question_id": db_question.question_id,
            "user_id": db_question.user_id,
            "message": db_question.message,
            "status": db_question.status.value,
            "created_at": db_question.created_at.isoformat(),
            "updated_at": db_question.updated_at.isoformat(),
            "username": db_question.user.username if db_question.user else None
        }
    }
    asyncio.create_task(manager.broadcast(question_data))
    
    return db_question

# Answer endpoints
@app.post("/api/answers", response_model=AnswerResponse, status_code=status.HTTP_201_CREATED)
def create_answer(
    answer: AnswerCreate,
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_current_user_optional)
):
    # Verify question exists
    db_question = db.query(Question).filter(Question.question_id == answer.question_id).first()
    if not db_question:
        raise HTTPException(status_code=404, detail="Question not found")
    
    db_answer = Answer(
        question_id=answer.question_id,
        message=answer.message,
        user_id=current_user.user_id if current_user else None
    )
    db.add(db_answer)
    db.commit()
    db.refresh(db_answer)
    
    # Broadcast new answer via WebSocket
    answer_data = {
        "type": "new_answer",
        "answer": {
            "answer_id": db_answer.answer_id,
            "question_id": db_answer.question_id,
            "user_id": db_answer.user_id,
            "message": db_answer.message,
            "created_at": db_answer.created_at.isoformat(),
            "username": current_user.username if current_user else None
        }
    }
    asyncio.create_task(manager.broadcast(answer_data))
    
    return db_answer

@app.get("/api/questions/{question_id}/answers", response_model=List[AnswerResponse])
def get_answers(question_id: int, db: Session = Depends(get_db)):
    answers = db.query(Answer).filter(Answer.question_id == question_id).order_by(Answer.created_at).all()
    result = []
    for a in answers:
        a_dict = {
            "answer_id": a.answer_id,
            "question_id": a.question_id,
            "user_id": a.user_id,
            "message": a.message,
            "created_at": a.created_at,
            "username": a.user.username if a.user else None
        }
        result.append(AnswerResponse(**a_dict))
    return result

# RAG suggestion endpoint
@app.get("/api/questions/{question_id}/suggest")
async def suggest_answer(question_id: int, db: Session = Depends(get_db)):
    db_question = db.query(Question).filter(Question.question_id == question_id).first()
    if not db_question:
        raise HTTPException(status_code=404, detail="Question not found")
    
    suggestion = await rag_service.suggest_answer(db_question.message)
    return {"suggestion": suggestion}

# WebSocket endpoint for real-time updates
@app.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    await manager.connect(websocket)
    try:
        while True:
            # Keep connection alive and handle incoming messages
            data = await websocket.receive_text()
            # Echo back or handle client messages if needed
            await websocket.send_json({"type": "pong", "message": "Connection active"})
    except WebSocketDisconnect:
        manager.disconnect(websocket)

