from pydantic import BaseModel, EmailStr, validator
from datetime import datetime
from typing import Optional, List
from app.models import QuestionStatus

class UserCreate(BaseModel):
    username: str
    email: EmailStr
    password: str

class UserLogin(BaseModel):
    username: str
    password: str

class UserResponse(BaseModel):
    user_id: int
    username: str
    email: str
    is_admin: int
    
    class Config:
        from_attributes = True

class Token(BaseModel):
    access_token: str
    token_type: str

class QuestionCreate(BaseModel):
    message: str
    
    @validator('message')
    def message_not_empty(cls, v):
        if not v or not v.strip():
            raise ValueError('Question message cannot be blank')
        return v.strip()

class QuestionResponse(BaseModel):
    question_id: int
    user_id: Optional[int]
    message: str
    status: QuestionStatus
    created_at: datetime
    updated_at: datetime
    username: Optional[str] = None
    
    class Config:
        from_attributes = True

class AnswerCreate(BaseModel):
    question_id: int
    message: str
    
    @validator('message')
    def message_not_empty(cls, v):
        if not v or not v.strip():
            raise ValueError('Answer message cannot be blank')
        return v.strip()

class AnswerResponse(BaseModel):
    answer_id: int
    question_id: int
    user_id: Optional[int]
    message: str
    created_at: datetime
    username: Optional[str] = None
    
    class Config:
        from_attributes = True

class QuestionUpdate(BaseModel):
    status: QuestionStatus
