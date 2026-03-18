# 🛠️ MeetSpace Setup Guide for VS Code

## 📋 Step-by-Step Instructions

---

## Step 1: Download & Open in VS Code

1. Download/clone the project
2. Open VS Code
3. Click `File` → `Open Folder`
4. Select the `meetspace` folder

---

## Step 2: Install VS Code Extensions

Press `Ctrl+Shift+X` (or `Cmd+Shift+X` on Mac) and install:

- **ES7+ React/Redux/React-Native snippets**
- **Tailwind CSS IntelliSense**
- **Prettier - Code formatter**
- **ESLint**

---

## Step 3: Install Dependencies

Open Terminal in VS Code: `Ctrl+`` (backtick key)

**Terminal 1 - Install Frontend:**
```bash
npm install
```

**Terminal 2 - Install Backend:**
```bash
cd backend
npm install
```

---

## Step 4: Get Required API Keys

### MongoDB (Database) - FREE
1. Go to https://cloud.mongodb.com
2. Create free account
3. Create cluster (choose FREE M0)
4. Go to "Database Access" → Add user
5. Go to "Network Access" → Add IP (0.0.0.0/0)
6. Click "Connect" → "Connect your application"
7. Copy the connection string

### Gemini API (AI) - FREE
1. Go to https://makersuite.google.com/app/apikey
2. Sign in with Google
3. Click "Create API Key"
4. Copy the key

### Razorpay (Payments) - FREE Test Mode
1. Go to https://dashboard.razorpay.com
2. Create account
3. Go to Settings → API Keys
4. Generate test keys
5. Copy Key ID and Secret

---

## Step 5: Configure Environment

### Backend (.env)

1. Open `backend/.env`
2. Replace values:

```env
PORT=5000
NODE_ENV=development

# PASTE YOUR MONGODB URI HERE
MONGO_URI=mongodb+srv://YOUR_USER:YOUR_PASSWORD@cluster.mongodb.net/meetspace

# Change this secret
JWT_SECRET=your-secret-key-minimum-32-characters

# Frontend URL
FRONTEND_URL=http://localhost:5173

# PASTE YOUR GEMINI API KEY HERE
GEMINI_API_KEY=AIzaSy...

# PASTE YOUR RAZORPAY KEYS HERE (optional)
RAZORPAY_KEY_ID=rzp_test_...
RAZORPAY_KEY_SECRET=...
```

### Frontend (.env)

1. Create `.env` file in root folder
2. Add:

```env
VITE_API_URL=http://localhost:5000/api
VITE_SOCKET_URL=http://localhost:5000
VITE_RAZORPAY_KEY_ID=rzp_test_...
```

---

## Step 6: Start the Application

### Method 1: Two Terminals (Recommended)

**Terminal 1 - Backend:**
```bash
cd backend
npm run dev
```
Should show: `Server running on port 5000`

**Terminal 2 - Frontend:**
```bash
npm run dev
```
Should show: `Local: http://localhost:5173`

### Method 2: Using VS Code Tasks

1. Press `Ctrl+Shift+P`
2. Type "Tasks: Run Task"
3. Select "Start Backend" or "Start Frontend"

---

## Step 7: Access the Application

1. Open browser
2. Go to: **http://localhost:5173**

---

## 🔑 Login Credentials

| Account | Email | Password |
|---------|-------|----------|
| **Super Admin** | hubbagamer2010@gmail.com | Hubba@2010 |
| **Demo User** | demo@meetspace.com | demo123 |

---

## ✅ Quick Test Checklist

- [ ] Frontend loads at localhost:5173
- [ ] Backend runs at localhost:5000
- [ ] Can register new account
- [ ] Can login
- [ ] Can create meeting
- [ ] Video/audio works
- [ ] Chat works

---

## 🐛 Common Issues

### "npm install" fails
```bash
# Clear npm cache
npm cache clean --force

# Delete node_modules and reinstall
rm -rf node_modules
npm install
```

### "Cannot connect to MongoDB"
- Check your connection string is correct
- Ensure password doesn't have special characters (or encode them)
- Whitelist IP: 0.0.0.0/0 in MongoDB Atlas Network Access

### "CORS error"
- Make sure FRONTEND_URL in backend/.env is correct
- Should be: `http://localhost:5173`

### "Camera/Mic not working"
- Click "Allow" on browser permission popup
- Check if another app is using camera
- Try Chrome browser

### Port already in use
```bash
# Kill process on port 5000
npx kill-port 5000

# Kill process on port 5173
npx kill-port 5173
```

---

## 📁 Project Structure Overview

```
meetspace/
│
├── 📂 Frontend (in root)
│   ├── src/
│   │   ├── pages/          ← Page components
│   │   ├── components/     ← Reusable UI
│   │   ├── services/       ← API calls
│   │   ├── context/        ← React state
│   │   └── hooks/          ← Custom hooks
│   ├── index.html
│   └── package.json
│
└── 📂 backend/
    ├── server.js           ← Main server
    ├── routes/             ← API routes
    ├── controllers/        ← Business logic
    ├── models/             ← Database schemas
    ├── middleware/         ← Auth, validation
    └── package.json
```

---

## 🎉 You're Ready!

Start building your video conferencing empire! 🚀

Need help? Check the main README.md for more details.
