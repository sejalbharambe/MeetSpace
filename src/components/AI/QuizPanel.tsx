import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  BookOpen, CheckCircle, XCircle, Clock, 
  Award, ChevronRight, Loader2, AlertCircle
} from 'lucide-react';

interface Question {
  id: string;
  question: string;
  options: { id: string; text: string }[];
  difficulty: 'easy' | 'medium' | 'hard';
  points: number;
}

interface Quiz {
  _id: string;
  title: string;
  description: string;
  questions: Question[];
  settings: {
    timeLimit: number;
    passingScore: number;
  };
}

interface QuizResult {
  submission: {
    totalScore: number;
    maxScore: number;
    percentage: number;
    grade: string;
    answers: { questionId: string; isCorrect: boolean }[];
  };
  passed: boolean;
  correctAnswers: { questionId: string; correctAnswer: string; explanation: string }[];
}

interface Props {
  meetingId: string;
  isOpen: boolean;
  onClose: () => void;
}

export default function QuizPanel({ meetingId, isOpen, onClose }: Props) {
  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [loading, setLoading] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState(false);
  const [result, setResult] = useState<QuizResult | null>(null);
  const [timeLeft, setTimeLeft] = useState<number | null>(null);

  useEffect(() => {
    if (isOpen) {
      fetchQuiz();
    }
  }, [isOpen, meetingId]);

  useEffect(() => {
    if (timeLeft !== null && timeLeft > 0 && !submitted) {
      const timer = setTimeout(() => setTimeLeft(timeLeft - 1), 1000);
      return () => clearTimeout(timer);
    } else if (timeLeft === 0 && !submitted) {
      handleSubmit();
    }
  }, [timeLeft, submitted]);

  const fetchQuiz = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(`/api/ai-modules/quiz/meeting/${meetingId}`, {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
      });
      if (response.ok) {
        const data = await response.json();
        if (data.data.length > 0) {
          // Get the quiz without answers
          const quizResponse = await fetch(`/api/ai-modules/quiz/${data.data[0]._id}`, {
            headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
          });
          if (quizResponse.ok) {
            const quizData = await quizResponse.json();
            setQuiz(quizData.data);
            if (quizData.data.settings.timeLimit > 0) {
              setTimeLeft(quizData.data.settings.timeLimit * 60);
            }
          }
        }
      }
    } catch (err) {
      setError('Failed to load quiz');
    } finally {
      setLoading(false);
    }
  };

  const generateQuiz = async () => {
    setGenerating(true);
    setError(null);
    try {
      const response = await fetch(`/api/ai-modules/quiz/generate/${meetingId}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({ questionCount: 5, difficulty: 'medium' })
      });
      if (response.ok) {
        const data = await response.json();
        setQuiz(data.data);
        if (data.data.settings.timeLimit > 0) {
          setTimeLeft(data.data.settings.timeLimit * 60);
        }
      } else {
        throw new Error('Failed to generate quiz');
      }
    } catch (err) {
      setError('Failed to generate quiz. Make sure there is enough transcript data.');
    } finally {
      setGenerating(false);
    }
  };

  const handleAnswer = (questionId: string, answerId: string) => {
    setAnswers(prev => ({ ...prev, [questionId]: answerId }));
  };

  const handleSubmit = async () => {
    if (!quiz) return;

    try {
      const response = await fetch(`/api/ai-modules/quiz/${quiz._id}/submit`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({
          answers: Object.entries(answers).map(([questionId, answer]) => ({
            questionId,
            answer
          })),
          timeTaken: quiz.settings.timeLimit > 0 ? (quiz.settings.timeLimit * 60) - (timeLeft || 0) : 0
        })
      });

      if (response.ok) {
        const data = await response.json();
        setResult(data.data);
        setSubmitted(true);
      }
    } catch (err) {
      setError('Failed to submit quiz');
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const resetQuiz = () => {
    setAnswers({});
    setSubmitted(false);
    setResult(null);
    setCurrentQuestion(0);
    if (quiz?.settings.timeLimit) {
      setTimeLeft(quiz.settings.timeLimit * 60);
    }
  };

  if (!isOpen) return null;

  return (
    <motion.div
      initial={{ opacity: 0, x: 300 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 300 }}
      className="fixed right-0 top-0 h-full w-96 bg-white shadow-xl z-50 flex flex-col"
    >
      {/* Header */}
      <div className="p-4 border-b bg-gradient-to-r from-green-500 to-teal-500 text-white">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <BookOpen className="w-5 h-5" />
            <h2 className="font-semibold">AI Quiz</h2>
          </div>
          <button onClick={onClose} className="text-white/80 hover:text-white">✕</button>
        </div>
        {timeLeft !== null && !submitted && (
          <div className="flex items-center gap-2 mt-2 text-sm">
            <Clock className="w-4 h-4" />
            <span>Time left: {formatTime(timeLeft)}</span>
          </div>
        )}
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto">
        {loading ? (
          <div className="flex items-center justify-center h-full">
            <Loader2 className="w-8 h-8 text-green-500 animate-spin" />
          </div>
        ) : !quiz ? (
          <div className="p-6 text-center">
            <div className="w-16 h-16 rounded-full bg-green-100 flex items-center justify-center mx-auto mb-4">
              <BookOpen className="w-8 h-8 text-green-600" />
            </div>
            <h3 className="font-semibold text-gray-800 mb-2">Generate Quiz</h3>
            <p className="text-sm text-gray-500 mb-4">
              Create a quiz based on the meeting transcript to test understanding.
            </p>
            <button
              onClick={generateQuiz}
              disabled={generating}
              className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 flex items-center gap-2 mx-auto"
            >
              {generating ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <BookOpen className="w-4 h-4" />
              )}
              Generate Quiz
            </button>
            {error && (
              <div className="mt-4 p-3 bg-red-50 rounded-lg flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-red-500 flex-shrink-0 mt-0.5" />
                <p className="text-sm text-red-600">{error}</p>
              </div>
            )}
          </div>
        ) : submitted && result ? (
          <div className="p-6">
            {/* Result Summary */}
            <div className={`p-6 rounded-xl text-center mb-6 ${
              result.passed ? 'bg-green-50' : 'bg-red-50'
            }`}>
              <div className={`w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-3 ${
                result.passed ? 'bg-green-100' : 'bg-red-100'
              }`}>
                {result.passed ? (
                  <Award className="w-8 h-8 text-green-600" />
                ) : (
                  <XCircle className="w-8 h-8 text-red-600" />
                )}
              </div>
              <h3 className={`text-2xl font-bold mb-1 ${
                result.passed ? 'text-green-700' : 'text-red-700'
              }`}>
                {result.submission.percentage}%
              </h3>
              <p className={`text-sm ${result.passed ? 'text-green-600' : 'text-red-600'}`}>
                Grade: {result.submission.grade} • {result.passed ? 'Passed!' : 'Not Passed'}
              </p>
              <p className="text-sm text-gray-500 mt-2">
                {result.submission.totalScore} / {result.submission.maxScore} points
              </p>
            </div>

            {/* Answer Review */}
            <h4 className="font-semibold text-gray-800 mb-3">Review Answers</h4>
            <div className="space-y-3">
              {quiz.questions.map((q, index) => {
                const answer = result.submission.answers.find(a => a.questionId === q.id);
                const correct = result.correctAnswers?.find(a => a.questionId === q.id);
                
                return (
                  <div
                    key={q.id}
                    className={`p-3 rounded-lg border ${
                      answer?.isCorrect ? 'border-green-200 bg-green-50' : 'border-red-200 bg-red-50'
                    }`}
                  >
                    <div className="flex items-start gap-2">
                      {answer?.isCorrect ? (
                        <CheckCircle className="w-4 h-4 text-green-500 flex-shrink-0 mt-0.5" />
                      ) : (
                        <XCircle className="w-4 h-4 text-red-500 flex-shrink-0 mt-0.5" />
                      )}
                      <div>
                        <p className="text-sm font-medium">Q{index + 1}: {q.question}</p>
                        {correct && !answer?.isCorrect && (
                          <p className="text-xs text-gray-500 mt-1">
                            Correct: {q.options.find(o => o.id === correct.correctAnswer)?.text}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <button
              onClick={resetQuiz}
              className="w-full mt-6 py-2 border border-green-600 text-green-600 rounded-lg hover:bg-green-50"
            >
              Try Again
            </button>
          </div>
        ) : (
          <div className="p-4">
            {/* Progress */}
            <div className="mb-4">
              <div className="flex justify-between text-sm text-gray-500 mb-1">
                <span>Question {currentQuestion + 1} of {quiz.questions.length}</span>
                <span>{Object.keys(answers).length} answered</span>
              </div>
              <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                <motion.div
                  className="h-full bg-green-500"
                  initial={{ width: 0 }}
                  animate={{ width: `${((currentQuestion + 1) / quiz.questions.length) * 100}%` }}
                />
              </div>
            </div>

            {/* Question */}
            <AnimatePresence mode="wait">
              <motion.div
                key={currentQuestion}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
              >
                <div className="bg-gray-50 rounded-lg p-4 mb-4">
                  <span className={`text-xs px-2 py-0.5 rounded ${
                    quiz.questions[currentQuestion].difficulty === 'easy' 
                      ? 'bg-green-100 text-green-700'
                      : quiz.questions[currentQuestion].difficulty === 'hard'
                      ? 'bg-red-100 text-red-700'
                      : 'bg-yellow-100 text-yellow-700'
                  }`}>
                    {quiz.questions[currentQuestion].difficulty} • {quiz.questions[currentQuestion].points} pts
                  </span>
                  <p className="mt-2 font-medium text-gray-800">
                    {quiz.questions[currentQuestion].question}
                  </p>
                </div>

                {/* Options */}
                <div className="space-y-2">
                  {quiz.questions[currentQuestion].options.map(option => (
                    <button
                      key={option.id}
                      onClick={() => handleAnswer(quiz.questions[currentQuestion].id, option.id)}
                      className={`w-full p-3 text-left rounded-lg border transition-all ${
                        answers[quiz.questions[currentQuestion].id] === option.id
                          ? 'border-green-500 bg-green-50 text-green-700'
                          : 'border-gray-200 hover:border-gray-300'
                      }`}
                    >
                      <span className="font-medium mr-2">{option.id.toUpperCase()}.</span>
                      {option.text}
                    </button>
                  ))}
                </div>
              </motion.div>
            </AnimatePresence>

            {/* Navigation */}
            <div className="flex gap-2 mt-6">
              <button
                onClick={() => setCurrentQuestion(Math.max(0, currentQuestion - 1))}
                disabled={currentQuestion === 0}
                className="flex-1 py-2 border rounded-lg disabled:opacity-50"
              >
                Previous
              </button>
              {currentQuestion === quiz.questions.length - 1 ? (
                <button
                  onClick={handleSubmit}
                  disabled={Object.keys(answers).length < quiz.questions.length}
                  className="flex-1 py-2 bg-green-600 text-white rounded-lg disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  Submit Quiz
                </button>
              ) : (
                <button
                  onClick={() => setCurrentQuestion(Math.min(quiz.questions.length - 1, currentQuestion + 1))}
                  className="flex-1 py-2 bg-green-600 text-white rounded-lg flex items-center justify-center gap-2"
                >
                  Next <ChevronRight className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* Question Navigator */}
            <div className="mt-4 flex flex-wrap gap-1">
              {quiz.questions.map((q, i) => (
                <button
                  key={q.id}
                  onClick={() => setCurrentQuestion(i)}
                  className={`w-8 h-8 rounded text-xs font-medium ${
                    i === currentQuestion
                      ? 'bg-green-600 text-white'
                      : answers[q.id]
                      ? 'bg-green-100 text-green-700'
                      : 'bg-gray-100 text-gray-600'
                  }`}
                >
                  {i + 1}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </motion.div>
  );
}
