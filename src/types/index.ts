export interface User {
  id: string;
  name: string;
  email: string;
  role: 'user' | 'admin' | 'super-admin';
  plan: 'free' | 'pro' | 'premium';
  status: 'active' | 'inactive' | 'blocked';
  avatar?: string;
  meetingsCount?: number;
  createdAt?: string;
  lastLogin?: string;
}

export interface Meeting {
  id: string;
  meetingId: string;
  title: string;
  hostId: string;
  hostName: string;
  participants: Participant[];
  status: 'scheduled' | 'ongoing' | 'completed';
  startTime?: string;
  endTime?: string;
  duration?: number;
  hasRecording: boolean;
  transcript?: string;
  summary?: string;
  createdAt: string;
}

export interface Recording {
  id: string;
  visibilityMeetingId: string;
  visibilityUserId: string;
  userName: string;
  title: string;
  filename: string;
  filepath?: string;
  size: number;
  duration: number;
  format: string;
  createdAt: string;
  url?: string;
}

export interface ChatMessage {
  id: string;
visibilityUserId: string;
  userName: string;
  message: string;
  timestamp: string;
}

export interface Participant {
  id: string;
  visibilityUserId?: string;
  name: string;
  isMuted: boolean;
  isVideoOff: boolean;
  isHost: boolean;
  isSpeaking?: boolean;
  joinedAt?: string;
  leftAt?: string;
}

export interface CursorPosition {
  visibilityUserId: string;
  userName: string;
  x: number;
  y: number;
}

export interface Reaction {
  id: string;
  visibilityUserId: string;
  userName: string;
  emoji: string;
  timestamp: number;
}

export interface Subscription {
  id: string;
  visibilityUserId: string;
  userName: string;
  userEmail: string;
  plan: 'free' | 'pro' | 'premium';
  price: number;
  currency: string;
  status: 'active' | 'cancelled' | 'expired';
  startDate: string;
  expiryDate: string;
  autoRenew: boolean;
  razorpaySubscriptionId?: string;
}

export interface Payment {
  id: string;
  visibilityUserId: string;
  userName: string;
  userEmail: string;
  amount: number;
  currency: string;
  plan: 'pro' | 'premium';
  status: 'pending' | 'success' | 'failed' | 'refunded';
  method: 'card' | 'upi' | 'netbanking' | 'wallet';
  razorpayOrderId: string;
  razorpayPaymentId?: string;
  razorpaySignature?: string;
  refundedAt?: string;
  createdAt: string;
}

export interface Withdrawal {
  id: string;
  adminId: string;
  amount: number;
  currency: string;
  method: 'bank' | 'upi';
  bankDetails?: {
    accountNumber: string;
    ifscCode: string;
    accountName: string;
    bankName: string;
  };
  upiId?: string;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  processedAt?: string;
  createdAt: string;
}

export interface PricingPlan {
  plan: 'free' | 'pro' | 'premium';
  name: string;
  price: number;
  currency: string;
  interval: 'month' | 'year';
  features: string[];
  limits: {
    meetingDuration: number;
    meetingsPerMonth: number;
    recording: boolean;
    aiSummary: boolean;
    screenShare: boolean;
  };
  isActive: boolean;
}

export interface AdminStats {
  totalUsers: number;
  totalMeetings: number;
  activeMeetings: number;
  totalSubscriptions: number;
  totalRevenue: number;
}

export interface AuthResponse {
  token: string;
  user: User;
}
