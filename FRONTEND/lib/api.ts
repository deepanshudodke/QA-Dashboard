import axios from 'axios';
import Cookies from 'js-cookie';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add token to requests if available
api.interceptors.request.use((config) => {
  const token = Cookies.get('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export interface User {
  user_id: number;
  username: string;
  email: string;
  is_admin: number;
}

export interface Question {
  question_id: number;
  user_id: number | null;
  message: string;
  status: 'Pending' | 'Escalated' | 'Answered';
  created_at: string;
  updated_at: string;
  username: string | null;
}

export interface Answer {
  answer_id: number;
  question_id: number;
  user_id: number | null;
  message: string;
  created_at: string;
  username: string | null;
}

export interface LoginResponse {
  access_token: string;
  token_type: string;
}

// Auth API
export const authAPI = {
  register: async (username: string, email: string, password: string): Promise<User> => {
    const response = await api.post('/api/register', { username, email, password });
    return response.data;
  },

  login: async (username: string, password: string): Promise<LoginResponse> => {
    const formData = new FormData();
    formData.append('username', username);
    formData.append('password', password);
    const response = await api.post('/api/login', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data;
  },

  getMe: async (): Promise<User> => {
    const response = await api.get('/api/me');
    return response.data;
  },
};

// Questions API
export const questionsAPI = {
  getQuestions: async (): Promise<Question[]> => {
    const response = await api.get('/api/questions');
    return response.data;
  },

  createQuestion: async (message: string): Promise<Question> => {
    const response = await api.post('/api/questions', { message });
    return response.data;
  },

  updateQuestion: async (questionId: number, status: 'Pending' | 'Escalated' | 'Answered'): Promise<Question> => {
    const response = await api.put(`/api/questions/${questionId}`, { status });
    return response.data;
  },

  escalateQuestion: async (questionId: number): Promise<Question> => {
    const response = await api.post(`/api/questions/${questionId}/escalate`);
    return response.data;
  },

  getSuggestions: async (questionId: number): Promise<{ suggestion: string }> => {
    const response = await api.get(`/api/questions/${questionId}/suggest`);
    return response.data;
  },
};

// Answers API
export const answersAPI = {
  getAnswers: async (questionId: number): Promise<Answer[]> => {
    const response = await api.get(`/api/questions/${questionId}/answers`);
    return response.data;
  },

  createAnswer: async (questionId: number, message: string): Promise<Answer> => {
    const response = await api.post('/api/answers', { question_id: questionId, message });
    return response.data;
  },
};

export default api;

