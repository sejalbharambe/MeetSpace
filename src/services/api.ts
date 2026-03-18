// MeetSpace Production API Service
// Real backend connections - NO DEMO CODE

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

// Token management
const getToken = (): string | null => {
  return localStorage.getItem('meetspace_token');
};

const setToken = (token: string): void => {
  localStorage.setItem('meetspace_token', token);
};

const removeToken = (): void => {
  localStorage.removeItem('meetspace_token');
  localStorage.removeItem('meetspace_user');
};

// API request helper
const apiRequest = async (
  endpoint: string,
  options: RequestInit = {}
): Promise<any> => {
  const token = getToken();
  
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    ...(token && { Authorization: `Bearer ${token}` }),
    ...options.headers,
  };

  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers,
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || 'API request failed');
  }

  return data;
};

// ============ AUTH API ============
export const authAPI = {
  register: async (name: string, email: string, password: string) => {
    const data = await apiRequest('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, password }),
    });
    if (data.token) {
      setToken(data.token);
      localStorage.setItem('meetspace_user', JSON.stringify(data.user));
    }
    return data;
  },

  login: async (email: string, password: string) => {
    const data = await apiRequest('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    if (data.token) {
      setToken(data.token);
      localStorage.setItem('meetspace_user', JSON.stringify(data.user));
    }
    return data;
  },

  logout: () => {
    removeToken();
  },

  getProfile: async () => {
    return apiRequest('/auth/profile');
  },

  updateProfile: async (data: { name?: string; avatar?: string }) => {
    return apiRequest('/auth/profile', {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },

  changePassword: async (currentPassword: string, newPassword: string) => {
    return apiRequest('/auth/change-password', {
      method: 'PUT',
      body: JSON.stringify({ currentPassword, newPassword }),
    });
  },

  getCurrentUser: () => {
    const userStr = localStorage.getItem('meetspace_user');
    return userStr ? JSON.parse(userStr) : null;
  },

  isAuthenticated: () => {
    return !!getToken();
  },
};

// ============ MEETING API ============
export const meetingAPI = {
  create: async (title?: string) => {
    return apiRequest('/meetings/create', {
      method: 'POST',
      body: JSON.stringify({ title }),
    });
  },

  join: async (meetingId: string) => {
    return apiRequest(`/meetings/join/${meetingId}`, {
      method: 'POST',
    });
  },

  leave: async (meetingId: string) => {
    return apiRequest(`/meetings/leave/${meetingId}`, {
      method: 'POST',
    });
  },

  end: async (meetingId: string) => {
    return apiRequest(`/meetings/end/${meetingId}`, {
      method: 'POST',
    });
  },

  getDetails: async (meetingId: string) => {
    return apiRequest(`/meetings/${meetingId}`);
  },

  getHistory: async () => {
    return apiRequest('/meetings/history');
  },

  getActive: async () => {
    return apiRequest('/meetings/active');
  },
};

// ============ RECORDING API ============
export const recordingAPI = {
  save: async (meetingId: string, blob: Blob) => {
    const token = getToken();
    const formData = new FormData();
    formData.append('recording', blob, `recording-${meetingId}.webm`);
    formData.append('meetingId', meetingId);

    const response = await fetch(`${API_URL}/recordings/upload`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
      },
      body: formData,
    });

    return response.json();
  },

  getAll: async () => {
    return apiRequest('/recordings');
  },

  get: async (id: string) => {
    return apiRequest(`/recordings/${id}`);
  },

  delete: async (id: string) => {
    return apiRequest(`/recordings/${id}`, {
      method: 'DELETE',
    });
  },

  getDownloadUrl: (id: string) => {
    return `${API_URL}/recordings/download/${id}?token=${getToken()}`;
  },
};

// ============ SUBSCRIPTION API ============
export const subscriptionAPI = {
  getPlans: async () => {
    return apiRequest('/subscriptions/plans');
  },

  getCurrent: async () => {
    return apiRequest('/subscriptions/current');
  },

  subscribe: async (planId: string) => {
    return apiRequest('/subscriptions/subscribe', {
      method: 'POST',
      body: JSON.stringify({ planId }),
    });
  },

  cancel: async () => {
    return apiRequest('/subscriptions/cancel', {
      method: 'POST',
    });
  },

  checkAccess: async (feature: string) => {
    return apiRequest(`/subscriptions/access/${feature}`);
  },
};

// ============ PAYMENT API ============
export const paymentAPI = {
  createOrder: async (planId: string) => {
    return apiRequest('/payments/create-order', {
      method: 'POST',
      body: JSON.stringify({ planId }),
    });
  },

  verifyPayment: async (paymentData: {
    razorpay_order_id: string;
    razorpay_payment_id: string;
    razorpay_signature: string;
    planId: string;
  }) => {
    return apiRequest('/payments/verify', {
      method: 'POST',
      body: JSON.stringify(paymentData),
    });
  },

  getHistory: async () => {
    return apiRequest('/payments/history');
  },
};

// ============ AI API ============
export const aiAPI = {
  generateSummary: async (meetingId: string, transcript: string) => {
    return apiRequest('/ai/summary', {
      method: 'POST',
      body: JSON.stringify({ meetingId, transcript }),
    });
  },

  getSummary: async (meetingId: string) => {
    return apiRequest(`/ai/summary/${meetingId}`);
  },
};

// ============ ADMIN API ============
export const adminAPI = {
  // Auth
  login: async (email: string, password: string) => {
    const data = await apiRequest('/admin/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    if (data.token) {
      setToken(data.token);
      localStorage.setItem('meetspace_user', JSON.stringify(data.user));
    }
    return data;
  },

  // Dashboard
  getStats: async () => {
    return apiRequest('/admin/stats');
  },

  // Users
  getUsers: async (params?: { page?: number; limit?: number; search?: string }) => {
    const query = new URLSearchParams(params as any).toString();
    return apiRequest(`/admin/users?${query}`);
  },

  getUser: async (id: string) => {
    return apiRequest(`/admin/users/${id}`);
  },

  updateUser: async (id: string, data: any) => {
    return apiRequest(`/admin/users/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },

  deleteUser: async (id: string) => {
    return apiRequest(`/admin/users/${id}`, {
      method: 'DELETE',
    });
  },

  blockUser: async (id: string, blocked: boolean) => {
    return apiRequest(`/admin/users/${id}/block`, {
      method: 'PUT',
      body: JSON.stringify({ blocked }),
    });
  },

  grantPremium: async (id: string, plan: string, duration: number) => {
    return apiRequest(`/admin/users/${id}/grant-premium`, {
      method: 'POST',
      body: JSON.stringify({ plan, duration }),
    });
  },

  // Meetings
  getMeetings: async (params?: { page?: number; limit?: number; status?: string }) => {
    const query = new URLSearchParams(params as any).toString();
    return apiRequest(`/admin/meetings?${query}`);
  },

  endMeeting: async (id: string) => {
    return apiRequest(`/admin/meetings/${id}/end`, {
      method: 'POST',
    });
  },

  deleteMeeting: async (id: string) => {
    return apiRequest(`/admin/meetings/${id}`, {
      method: 'DELETE',
    });
  },

  // Recordings
  getRecordings: async (params?: { page?: number; limit?: number }) => {
    const query = new URLSearchParams(params as any).toString();
    return apiRequest(`/admin/recordings?${query}`);
  },

  deleteRecording: async (id: string) => {
    return apiRequest(`/admin/recordings/${id}`, {
      method: 'DELETE',
    });
  },

  // Subscriptions
  getSubscriptions: async (params?: { page?: number; limit?: number; status?: string }) => {
    const query = new URLSearchParams(params as any).toString();
    return apiRequest(`/admin/subscriptions?${query}`);
  },

  updateSubscription: async (id: string, data: any) => {
    return apiRequest(`/admin/subscriptions/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },

  cancelSubscription: async (id: string) => {
    return apiRequest(`/admin/subscriptions/${id}/cancel`, {
      method: 'POST',
    });
  },

  // Payments
  getPayments: async (params?: { page?: number; limit?: number; status?: string }) => {
    const query = new URLSearchParams(params as any).toString();
    return apiRequest(`/admin/payments?${query}`);
  },

  refundPayment: async (id: string) => {
    return apiRequest(`/admin/payments/${id}/refund`, {
      method: 'POST',
    });
  },

  // Withdrawals
  getWithdrawals: async (params?: { page?: number; limit?: number; status?: string }) => {
    const query = new URLSearchParams(params as any).toString();
    return apiRequest(`/admin/withdrawals?${query}`);
  },

  requestWithdrawal: async (data: {
    amount: number;
    method: string;
    accountDetails: any;
  }) => {
    return apiRequest('/admin/withdrawals/request', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  getBalance: async () => {
    return apiRequest('/admin/withdrawals/balance');
  },

  // Analytics
  getAnalytics: async (period?: string) => {
    return apiRequest(`/admin/analytics?period=${period || '30d'}`);
  },

  // Admin Management
  getAdmins: async () => {
    return apiRequest('/admin/admins');
  },

  createAdmin: async (data: { name: string; email: string; password: string; role: string }) => {
    return apiRequest('/admin/admins', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  updateAdmin: async (id: string, data: any) => {
    return apiRequest(`/admin/admins/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },

  deleteAdmin: async (id: string) => {
    return apiRequest(`/admin/admins/${id}`, {
      method: 'DELETE',
    });
  },

  // Pricing
  getPricing: async () => {
    return apiRequest('/admin/pricing');
  },

  updatePricing: async (plans: any[]) => {
    return apiRequest('/admin/pricing', {
      method: 'PUT',
      body: JSON.stringify({ plans }),
    });
  },

  // Settings
  getSettings: async () => {
    return apiRequest('/admin/settings');
  },

  updateSettings: async (settings: any) => {
    return apiRequest('/admin/settings', {
      method: 'PUT',
      body: JSON.stringify(settings),
    });
  },
};

// ============ AI MODULES API ============
export const aiModulesAPI = {
  // Meeting Brain
  generateMeetingInsights: async (meetingId: string, transcript: string, participants: any[]) => {
    return apiRequest(`/ai-modules/meeting-brain/${meetingId}/generate`, {
      method: 'POST',
      body: JSON.stringify({ transcript, participants }),
    });
  },

  getMeetingInsights: async (meetingId: string) => {
    return apiRequest(`/ai-modules/meeting-brain/${meetingId}`);
  },

  processTranscriptChunk: async (meetingId: string, chunk: string, speaker: string) => {
    return apiRequest(`/ai-modules/meeting-brain/${meetingId}/transcript`, {
      method: 'POST',
      body: JSON.stringify({ chunk, speaker }),
    });
  },

  // Engagement
  updateEngagement: async (meetingId: string, userId: string, userName: string, metrics: any) => {
    return apiRequest(`/ai-modules/engagement/${meetingId}/${userId}`, {
      method: 'POST',
      body: JSON.stringify({ userName, metrics }),
    });
  },

  incrementEngagementMetric: async (meetingId: string, userId: string, metric: string, amount: number) => {
    return apiRequest(`/ai-modules/engagement/${meetingId}/${userId}/increment`, {
      method: 'POST',
      body: JSON.stringify({ metric, amount }),
    });
  },

  getLeaderboard: async (meetingId: string) => {
    return apiRequest(`/ai-modules/engagement/${meetingId}/leaderboard`);
  },

  finalizeMeetingEngagement: async (meetingId: string) => {
    return apiRequest(`/ai-modules/engagement/${meetingId}/finalize`, {
      method: 'POST',
    });
  },

  getUserEngagementHistory: async () => {
    return apiRequest('/ai-modules/engagement/user/history');
  },

  getUserBadges: async (userId: string) => {
    return apiRequest(`/ai-modules/engagement/user/${userId}/badges`);
  },

  // Quiz
  generateQuiz: async (meetingId: string, options?: any) => {
    return apiRequest(`/ai-modules/quiz/generate/${meetingId}`, {
      method: 'POST',
      body: JSON.stringify(options || {}),
    });
  },

  getQuiz: async (quizId: string, includeAnswers?: boolean) => {
    return apiRequest(`/ai-modules/quiz/${quizId}?includeAnswers=${includeAnswers || false}`);
  },

  getMeetingQuizzes: async (meetingId: string) => {
    return apiRequest(`/ai-modules/quiz/meeting/${meetingId}`);
  },

  submitQuiz: async (quizId: string, answers: any[], timeTaken: number) => {
    return apiRequest(`/ai-modules/quiz/${quizId}/submit`, {
      method: 'POST',
      body: JSON.stringify({ answers, timeTaken }),
    });
  },

  getUserQuizResults: async (userId?: string) => {
    return apiRequest(`/ai-modules/quiz/user/${userId || 'me'}/results`);
  },

  // Revenue Insights (Admin)
  analyzeUserRevenue: async (userId: string) => {
    return apiRequest(`/ai-modules/revenue/analyze/${userId}`, {
      method: 'POST',
    });
  },

  getRevenueInsights: async (userId: string) => {
    return apiRequest(`/ai-modules/revenue/user/${userId}`);
  },

  getHighRiskUsers: async (limit?: number) => {
    return apiRequest(`/ai-modules/revenue/high-risk?limit=${limit || 20}`);
  },

  getUpgradeOpportunities: async (limit?: number) => {
    return apiRequest(`/ai-modules/revenue/upgrade-opportunities?limit=${limit || 20}`);
  },

  getRevenueDashboard: async () => {
    return apiRequest('/ai-modules/revenue/dashboard');
  },

  // Business Insights (Admin)
  generateBusinessInsights: async (period?: string) => {
    return apiRequest('/ai-modules/business-insights/generate', {
      method: 'POST',
      body: JSON.stringify({ period: period || 'monthly' }),
    });
  },

  getLatestBusinessInsights: async (period?: string) => {
    return apiRequest(`/ai-modules/business-insights/latest?period=${period || 'monthly'}`);
  },

  getChurnRiskUsers: async () => {
    return apiRequest('/ai-modules/business-insights/churn-risk');
  },

  getRevenuePredictions: async () => {
    return apiRequest('/ai-modules/business-insights/revenue-predictions');
  },

  getBusinessTrends: async () => {
    return apiRequest('/ai-modules/business-insights/trends');
  },

  getExecutiveSummary: async () => {
    return apiRequest('/ai-modules/business-insights/executive-summary');
  },

  // Security (Admin)
  getSecurityDashboard: async () => {
    return apiRequest('/ai-modules/security/dashboard');
  },

  getSecurityAlerts: async (filters?: any) => {
    const query = new URLSearchParams(filters || {}).toString();
    return apiRequest(`/ai-modules/security/alerts?${query}`);
  },

  getSecurityAlert: async (alertId: string) => {
    return apiRequest(`/ai-modules/security/alerts/${alertId}`);
  },

  updateAlertStatus: async (alertId: string, status: string, notes?: string) => {
    return apiRequest(`/ai-modules/security/alerts/${alertId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status, notes }),
    });
  },

  takeSecurityAction: async (alertId: string, action: string, notes?: string) => {
    return apiRequest(`/ai-modules/security/alerts/${alertId}/action`, {
      method: 'POST',
      body: JSON.stringify({ action, notes }),
    });
  },

  getUserRiskScore: async (userId: string) => {
    return apiRequest(`/ai-modules/security/user-risk/${userId}`);
  },

  getCriticalAlerts: async () => {
    return apiRequest('/ai-modules/security/critical');
  },
};

// ============ AI SUGGESTIONS API ============
export const aiSuggestionsAPI = {
  suggestTitle: async (participants: { name?: string; email: string }[], context?: any) => {
    return apiRequest('/ai-suggestions/suggest-title', {
      method: 'POST',
      body: JSON.stringify({ participants, context }),
    });
  },

  suggestAgenda: async (meetingTitle: string, participants: any[], duration?: number) => {
    return apiRequest('/ai-suggestions/suggest-agenda', {
      method: 'POST',
      body: JSON.stringify({ meetingTitle, participants, duration }),
    });
  },

  detectSilence: async (meetingId: string, silenceDuration: number, meetingDuration: number, context?: any) => {
    return apiRequest('/ai-suggestions/detect-silence', {
      method: 'POST',
      body: JSON.stringify({ meetingId, silenceDuration, meetingDuration, context }),
    });
  },

  suggestReply: async (meetingId: string, message: string, context?: any) => {
    return apiRequest('/ai-suggestions/suggest-reply', {
      method: 'POST',
      body: JSON.stringify({ meetingId, message, context }),
    });
  },

  generateSummary: async (meetingId: string, transcript: string, metadata?: any) => {
    return apiRequest('/ai-suggestions/generate-summary', {
      method: 'POST',
      body: JSON.stringify({ meetingId, transcript, metadata }),
    });
  },

  extractActions: async (meetingId: string, transcript: string) => {
    return apiRequest('/ai-suggestions/extract-actions', {
      method: 'POST',
      body: JSON.stringify({ meetingId, transcript }),
    });
  },

  generateSmartNotes: async (meetingId: string, recentTranscript: string, existingNotes?: string[]) => {
    return apiRequest('/ai-suggestions/smart-notes', {
      method: 'POST',
      body: JSON.stringify({ meetingId, recentTranscript, existingNotes }),
    });
  },

  analyzeParticipants: async (meetingId: string, participantData: any) => {
    return apiRequest('/ai-suggestions/participant-insights', {
      method: 'POST',
      body: JSON.stringify({ meetingId, participantData }),
    });
  },

  getUsageStats: async (days?: number) => {
    return apiRequest(`/ai-suggestions/my-usage?days=${days || 30}`);
  },

  getRateLimit: async (featureType: string) => {
    return apiRequest(`/ai-suggestions/rate-limit?featureType=${featureType}`);
  },

  updateAcceptance: async (logId: string, accepted: boolean) => {
    return apiRequest(`/ai-suggestions/acceptance/${logId}`, {
      method: 'PATCH',
      body: JSON.stringify({ accepted }),
    });
  },
};

// Export raw API request function for custom calls
export const api = {
  get: (url: string) => apiRequest(url),
  post: (url: string, data?: any) => apiRequest(url, { method: 'POST', body: JSON.stringify(data) }),
  put: (url: string, data?: any) => apiRequest(url, { method: 'PUT', body: JSON.stringify(data) }),
  patch: (url: string, data?: any) => apiRequest(url, { method: 'PATCH', body: JSON.stringify(data) }),
  delete: (url: string) => apiRequest(url, { method: 'DELETE' }),
};

export default {
  auth: authAPI,
  meeting: meetingAPI,
  recording: recordingAPI,
  subscription: subscriptionAPI,
  payment: paymentAPI,
  ai: aiAPI,
  admin: adminAPI,
  aiModules: aiModulesAPI,
  aiSuggestions: aiSuggestionsAPI,
};
