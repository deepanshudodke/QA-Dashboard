'use client';

import { useState, useEffect, FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { questionsAPI, answersAPI, authAPI, Question, Answer, User } from '@/lib/api';
import { WebSocketClient } from '@/lib/websocket';
import { validateQuestion, validateAnswer } from '@/lib/validation';
import Cookies from 'js-cookie';

export default function ForumPage() {
  const router = useRouter();
  const [questions, setQuestions] = useState<Question[]>([]);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [newQuestion, setNewQuestion] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [ws, setWs] = useState<WebSocketClient | null>(null);
  const [expandedQuestions, setExpandedQuestions] = useState<Set<number>>(new Set());
  const [answers, setAnswers] = useState<Map<number, Answer[]>>(new Map());
  const [newAnswers, setNewAnswers] = useState<Map<number, string>>(new Map());
  const [suggestions, setSuggestions] = useState<Map<number, string>>(new Map());

  useEffect(() => {
    loadUser();
    loadQuestions();
    connectWebSocket();
    
    return () => {
      if (ws) {
        ws.disconnect();
      }
    };
  }, []);

  const loadUser = async () => {
    const token = Cookies.get('token');
    if (token) {
      try {
        const user = await authAPI.getMe();
        setCurrentUser(user);
      } catch (err) {
        Cookies.remove('token');
      }
    }
  };

  const loadQuestions = async () => {
    try {
      const data = await questionsAPI.getQuestions();
      setQuestions(data);
    } catch (err: any) {
      setError('Failed to load questions');
    } finally {
      setLoading(false);
    }
  };

  const connectWebSocket = () => {
    const wsUrl = process.env.NEXT_PUBLIC_WS_URL || 'ws://localhost:8000/ws';
    const client = new WebSocketClient(wsUrl);
    
    client.on('new_question', (data: { question: Question }) => {
      setQuestions(prev => {
        // Check if question already exists
        if (prev.find(q => q.question_id === data.question.question_id)) {
          return prev;
        }
        // Add new question at the top
        return [data.question, ...prev];
      });
    });

    client.on('question_updated', (data: { question: Question }) => {
      setQuestions(prev => 
        prev.map(q => 
          q.question_id === data.question.question_id ? data.question : q
        ).sort((a, b) => {
          // Escalated first, then by timestamp
          if (a.status === 'Escalated' && b.status !== 'Escalated') return -1;
          if (a.status !== 'Escalated' && b.status === 'Escalated') return 1;
          return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
        })
      );
    });

    client.on('new_answer', (data: { answer: Answer }) => {
      setAnswers(prev => {
        const newAnswers = new Map(prev);
        const questionAnswers = newAnswers.get(data.answer.question_id) || [];
        newAnswers.set(data.answer.question_id, [...questionAnswers, data.answer]);
        return newAnswers;
      });
    });

    client.connect();
    setWs(client);
  };

  const handleValidateQuestion = (): boolean => {
    const validation = validateQuestion(newQuestion);
    if (!validation.isValid) {
      setError(validation.error || 'Invalid question');
      return false;
    }
    return true;
  };

  const handleSubmitQuestion = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    
    if (!handleValidateQuestion()) {
      return;
    }

    const questionText = newQuestion; // Store before clearing
    try {
      await questionsAPI.createQuestion(questionText);
      // Success - clear form and error
      setNewQuestion('');
      setError('');
      // Question will appear via WebSocket update
    } catch (err: any) {
      // Only show error for actual API errors (4xx, 5xx)
      // If it's a network error or timeout, the question might still have been created
      const status = err.response?.status;
      if (status && status >= 400 && status < 500) {
        // Client error (4xx) - show the error
        setError(err.response?.data?.detail || 'Failed to submit question');
      } else if (status && status >= 500) {
        // Server error (5xx) - show the error
        setError('Server error. Please try again later.');
      } else {
        // Network error, timeout, or other non-HTTP error
        // Question might have been created, so clear the form
        // The question will appear via WebSocket if it was created
        setNewQuestion('');
        // Don't show error for network issues since question might have succeeded
        console.warn('Network issue, but question may have been submitted');
      }
    }
  };

  const handleMarkAnswered = async (questionId: number) => {
    try {
      await questionsAPI.updateQuestion(questionId, 'Answered');
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to update question');
    }
  };

  const handleEscalate = async (questionId: number) => {
    try {
      await questionsAPI.escalateQuestion(questionId);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to escalate question');
    }
  };

  const toggleQuestion = async (questionId: number) => {
    const isExpanded = expandedQuestions.has(questionId);
    if (!isExpanded) {
      // Load answers
      try {
        const questionAnswers = await answersAPI.getAnswers(questionId);
        setAnswers(prev => {
          const newAnswers = new Map(prev);
          newAnswers.set(questionId, questionAnswers);
          return newAnswers;
        });
      } catch (err) {
        console.error('Failed to load answers');
      }
    }
    setExpandedQuestions(prev => {
      const newSet = new Set(prev);
      if (isExpanded) {
        newSet.delete(questionId);
      } else {
        newSet.add(questionId);
      }
      return newSet;
    });
  };

  const handleSubmitAnswer = async (questionId: number) => {
    const answerText = newAnswers.get(questionId) || '';
    const validation = validateAnswer(answerText);
    if (!validation.isValid) {
      setError(validation.error || 'Invalid answer');
      return;
    }

    try {
      await answersAPI.createAnswer(questionId, answerText);
      setNewAnswers(prev => {
        const newMap = new Map(prev);
        newMap.delete(questionId);
        return newMap;
      });
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to submit answer');
    }
  };

  const loadSuggestion = async (questionId: number) => {
    try {
      const response = await questionsAPI.getSuggestions(questionId);
      setSuggestions(prev => {
        const newMap = new Map(prev);
        newMap.set(questionId, response.suggestion);
        return newMap;
      });
    } catch (err) {
      console.error('Failed to load suggestion');
    }
  };

  const sortedQuestions = [...questions].sort((a, b) => {
    // Escalated first
    if (a.status === 'Escalated' && b.status !== 'Escalated') return -1;
    if (a.status !== 'Escalated' && b.status === 'Escalated') return 1;
    // Then by timestamp (newest first)
    return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
  });

  const formatTimestamp = (timestamp: string) => {
    return new Date(timestamp).toLocaleString();
  };

  const getStatusClass = (status: string) => {
    return `status-badge status-${status.toLowerCase()}`;
  };

  if (loading) {
    return <div className="container">Loading...</div>;
  }

  return (
    <div className="container">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <h1>Q&A Forum</h1>
        <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
          {currentUser && (
            <span style={{ marginRight: '10px' }}>
              {currentUser.username} {currentUser.is_admin === 1 && '(Admin)'}
            </span>
          )}
          {currentUser ? (
            <button
              className="btn btn-secondary"
              onClick={() => {
                Cookies.remove('token');
                router.push('/login');
              }}
            >
              Logout
            </button>
          ) : (
            <Link href="/login" className="btn btn-primary" style={{ textDecoration: 'none' }}>
              Login
            </Link>
          )}
        </div>
      </div>

      {/* Submit Question Form */}
      <div className="card">
        <h2>Ask a Question</h2>
        <form onSubmit={handleSubmitQuestion}>
          <textarea
            className="input"
            rows={4}
            placeholder="Enter your question..."
            value={newQuestion}
            onChange={(e) => setNewQuestion(e.target.value)}
          />
          {error && <div className="error">{error}</div>}
          <button type="submit" className="btn btn-primary">
            Submit Question
          </button>
        </form>
      </div>

      {/* Questions List */}
      <div>
        <h2 style={{ marginBottom: '20px' }}>Questions</h2>
        {sortedQuestions.length === 0 ? (
          <div className="card">No questions yet. Be the first to ask!</div>
        ) : (
          sortedQuestions.map((question) => (
            <div key={question.question_id} className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: '10px' }}>
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', gap: '10px', alignItems: 'center', marginBottom: '10px' }}>
                    <span className={getStatusClass(question.status)}>{question.status}</span>
                    <span style={{ fontSize: '12px', color: '#666' }}>
                      {formatTimestamp(question.created_at)}
                    </span>
                    {question.username && (
                      <span style={{ fontSize: '12px', color: '#666' }}>
                        by {question.username}
                      </span>
                    )}
                  </div>
                  <p style={{ marginBottom: '10px', fontSize: '18px' }}>{question.message}</p>
                </div>
              </div>

              <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                <button
                  className="btn btn-secondary"
                  onClick={() => toggleQuestion(question.question_id)}
                >
                  {expandedQuestions.has(question.question_id) ? 'Hide' : 'Show'} Answers
                </button>
                <button
                  className="btn btn-danger"
                  onClick={() => handleEscalate(question.question_id)}
                >
                  Escalate
                </button>
                {currentUser?.is_admin === 1 && question.status !== 'Answered' && (
                  <button
                    className="btn btn-success"
                    onClick={() => handleMarkAnswered(question.question_id)}
                  >
                    Mark as Answered
                  </button>
                )}
                <button
                  className="btn btn-secondary"
                  onClick={() => loadSuggestion(question.question_id)}
                >
                  Get AI Suggestion
                </button>
              </div>

              {/* AI Suggestion */}
              {suggestions.has(question.question_id) && (
                <div style={{ marginTop: '15px', padding: '15px', background: '#f0f0f0', borderRadius: '4px' }}>
                  <strong>AI Suggestion:</strong>
                  <p style={{ marginTop: '5px' }}>{suggestions.get(question.question_id)}</p>
                </div>
              )}

              {/* Answers Section */}
              {expandedQuestions.has(question.question_id) && (
                <div style={{ marginTop: '20px', borderTop: '1px solid #ddd', paddingTop: '20px' }}>
                  <h3>Answers</h3>
                  {answers.get(question.question_id)?.map((answer) => (
                    <div key={answer.answer_id} style={{ marginBottom: '15px', padding: '10px', background: '#f9f9f9', borderRadius: '4px' }}>
                      <div style={{ fontSize: '12px', color: '#666', marginBottom: '5px' }}>
                        {answer.username || 'Guest'} - {formatTimestamp(answer.created_at)}
                      </div>
                      <p>{answer.message}</p>
                    </div>
                  )) || <p style={{ color: '#666' }}>No answers yet.</p>}

                  {/* Submit Answer Form */}
                  <div style={{ marginTop: '15px' }}>
                    <textarea
                      className="input"
                      rows={3}
                      placeholder="Write your answer..."
                      value={newAnswers.get(question.question_id) || ''}
                      onChange={(e) => {
                        setNewAnswers(prev => {
                          const newMap = new Map(prev);
                          newMap.set(question.question_id, e.target.value);
                          return newMap;
                        });
                      }}
                    />
                    <button
                      className="btn btn-primary"
                      onClick={() => handleSubmitAnswer(question.question_id)}
                    >
                      Submit Answer
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}

