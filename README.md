# 🚀 MeetSpace - AI-Powered Video Conferencing Platform

A production-ready, enterprise-grade video conferencing SaaS platform with AI features, real-time collaboration, and monetization capabilities.

---

## 📁 Project Structure

```
meetspace/
│
├── 📂 src/                      ← FRONTEND (React + Vite)
│   ├── main.tsx                 # Entry point
│   ├── App.tsx                  # Main app with routes
│   ├── index.css                # Global styles
│   ├── context/                 # Auth & Theme contexts
│   ├── services/                # API services
│   ├── hooks/                   # Custom React hooks
│   ├── components/              # Reusable components
│   │   ├── AI/                  # AI feature panels
│   │   ├── RemoteControl/       # Remote control UI
│   │   ├── responsive/          # Mobile-responsive
│   │   ├── ui/                  # Animated UI components
│   │   ├── charts/              # Chart components
│   │   └── admin/               # Admin components
│   └── pages/                   # All pages
│       ├── Landing.tsx
│       ├── Login.tsx
│       ├── Dashboard.tsx
│       ├── Meeting.tsx
│       └── admin/               # Admin pages
│
├── 📂 backend/                  ← BACKEND (Node.js + Express)
│   ├── server.js                # Main server
│   ├── package.json             # Backend dependencies
│   ├── .env.example             # Environment template
│   ├── models/                  # MongoDB models (16 models)
│   ├── controllers/             # API controllers (20 controllers)
│   ├── routes/                  # API routes (15 route files)
│   ├── middleware/              # Auth & security middleware
│   ├── services/                # AI services (9 services)
│   ├── socket/                  # WebSocket handlers
│   └── utils/                   # Utility functions
│
├── 📄 index.html                # Frontend HTML entry
├── 📄 package.json              # Frontend dependencies
├── 📄 vite.config.ts            # Vite configuration
├── 📄 tailwind.config.js        # Tailwind CSS config
└── 📄 tsconfig.json             # TypeScript config
```

---

## 🚀 Quick Start

### Prerequisites

- **Node.js** 18+ ([Download](https://nodejs.org/))
- **MongoDB** ([MongoDB Atlas](https://cloud.mongodb.com/) - Free)
- **VS Code** ([Download](https://code.visualstudio.com/))

### Step 1: Clone & Install

```bash
# Clone the repository
git clone <your-repo-url>
cd meetspace

# Install frontend dependencies (root folder)
npm install

# Install backend dependencies
cd backend
npm install
cd ..
```

### Step 2: Setup Environment Variables

**Backend** - Create `backend/.env`:
```env
PORT=5000
NODE_ENV=development
MONGO_URI=mongodb+srv://username:password@cluster.mongodb.net/meetspace
JWT_SECRET=your-super-secret-key-minimum-32-characters
GEMINI_API_KEY=your-google-gemini-api-key
RAZORPAY_KEY_ID=rzp_test_xxxxxxxxxxxx
RAZORPAY_KEY_SECRET=xxxxxxxxxxxxxxxxxxxx
FRONTEND_URL=http://localhost:5173
```

**Frontend** - Create `.env` in root:
```env
VITE_API_URL=http://localhost:5000/api
VITE_SOCKET_URL=http://localhost:5000
```

### Step 3: Run the Application

**Terminal 1 - Backend:**
```bash
cd backend
npm run dev
```
✅ Backend runs on: http://localhost:5000

**Terminal 2 - Frontend:**
```bash
npm run dev
```
✅ Frontend runs on: http://localhost:5173

### Step 4: Open Browser

Go to: **http://localhost:5173**

---

## 🔑 Login Credentials

| Role | Email | Password |
|------|-------|----------|
| **Super Admin** | hubbagamer2010@gmail.com | Hubba@2010 |
| **Demo User** | demo@meetspace.com | demo123 |

---

## 🔗 API Keys Required

| Service | Purpose | Get Key |
|---------|---------|---------|
| **MongoDB** | Database | [cloud.mongodb.com](https://cloud.mongodb.com) |
| **Gemini** | AI Features | [makersuite.google.com](https://makersuite.google.com/app/apikey) |
| **Razorpay** | Payments | [dashboard.razorpay.com](https://dashboard.razorpay.com) |
| **Redis** | Caching (Optional) | [redis.com](https://redis.com) |

---

## ✨ Features

### 🎥 Video Conferencing
- HD video & audio calls
- Screen sharing
- Meeting recording
- Virtual backgrounds

### 🤖 AI Features
- Real-time transcription
- AI meeting summaries
- Action points extraction
- Smart chat suggestions
- AI-generated quizzes

### 🎮 Gamification
- Engagement scoring
- Leaderboards
- Badges & achievements
- Speaking time tracking

### 💰 Monetization
- Subscription plans (Free, Pro, Premium)
- Paid webinars
- Razorpay integration
- Revenue analytics

### 🎓 Education Mode
- Auto attendance
- AI-generated quizzes
- Performance reports
- Parent email reports

### 🛡️ Security
- JWT authentication
- Role-based access
- Rate limiting
- Input validation
- CSRF protection

### 📊 Admin Panel
- User management
- Revenue analytics
- Meeting monitoring
- AI usage stats
- Cache management

---

## 📱 Responsive Design

- ✅ Desktop (1280px+)
- ✅ Laptop (1024px)
- ✅ Tablet (768px)
- ✅ Mobile (480px)

---

## 🛠️ Tech Stack

**Frontend:**
- React 18 + TypeScript
- Vite (build tool)
- Tailwind CSS
- Framer Motion
- Socket.io Client

**Backend:**
- Node.js + Express
- MongoDB + Mongoose
- Socket.io
- JWT Authentication
- Redis (caching)

**AI:**
- Google Gemini API

**Payments:**
- Razorpay

---

## 📂 Backend Structure

```
backend/
├── models/                      # MongoDB Schemas
│   ├── User.js
│   ├── Meeting.js
│   ├── Recording.js
│   ├── Subscription.js
│   ├── Payment.js
│   ├── AI_MeetingInsights.js
│   ├── AI_EngagementScores.js
│   └── ... (16 models)
│
├── controllers/                 # API Logic
│   ├── authController.js
│   ├── meetingController.js
│   ├── AI_MeetingBrainController.js
│   └── ... (20 controllers)
│
├── routes/                      # API Endpoints
│   ├── auth.js
│   ├── meetings.js
│   ├── AI_routes.js
│   └── ... (15 routes)
│
├── middleware/                  # Security
│   ├── auth.js
│   ├── security.js
│   ├── validation.js
│   └── cache.js
│
├── services/                    # AI Services
│   ├── AI_MeetingBrainService.js
│   ├── AI_EngagementService.js
│   └── ... (9 services)
│
└── socket/                      # Real-time
    └── handler.js
```

---

## 🌐 Deployment

### Frontend → Vercel
```bash
# Build command
npm run build

# Output directory
dist
```

### Backend → Render
```bash
# Build command
npm install

# Start command
npm start
```

### Database → MongoDB Atlas
- Create free cluster
- Whitelist IP: 0.0.0.0/0
- Get connection string

---

## 📞 Support

For issues or questions, create a GitHub issue.

---

## 📄 License

MIT License - Free for personal and commercial use.

---

**Built with ❤️ by MeetSpace Team**
