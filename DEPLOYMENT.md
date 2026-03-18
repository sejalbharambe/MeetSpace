# 🚀 MeetSpace Live Deployment Guide

Complete guide to deploy MeetSpace live with real users and real payments.

---

## 📋 Prerequisites

1. **GitHub Account** - For code hosting
2. **Vercel Account** - For frontend hosting (free tier available)
3. **Render Account** - For backend hosting (free tier available)
4. **MongoDB Atlas Account** - For database (free tier available)
5. **Razorpay Account** - For payment processing
6. **Domain Name** (Optional) - For custom domain

---

## 🗄️ Step 1: Database Setup (MongoDB Atlas)

### 1.1 Create MongoDB Atlas Account
1. Go to [mongodb.com/atlas](https://mongodb.com/atlas)
2. Sign up for free account
3. Create a new project called "MeetSpace"

### 1.2 Create Cluster
1. Click "Build a Database"
2. Choose "FREE" tier (M0 Sandbox)
3. Select region closest to your users
4. Name: `meetspace-cluster`
5. Click "Create"

### 1.3 Setup Database Access
1. Go to "Database Access" in sidebar
2. Click "Add New Database User"
3. Username: `meetspace-admin`
4. Password: Generate a secure password (SAVE THIS!)
5. Role: "Read and write to any database"
6. Click "Add User"

### 1.4 Setup Network Access
1. Go to "Network Access" in sidebar
2. Click "Add IP Address"
3. Click "Allow Access from Anywhere" (0.0.0.0/0)
4. Click "Confirm"

### 1.5 Get Connection String
1. Go to "Database" in sidebar
2. Click "Connect" on your cluster
3. Choose "Connect your application"
4. Copy the connection string
5. Replace `<password>` with your database user password
6. Replace `myFirstDatabase` with `meetspace`

Example:
```
mongodb+srv://meetspace-admin:YOUR_PASSWORD@meetspace-cluster.xxxxx.mongodb.net/meetspace?retryWrites=true&w=majority
```

---

## 💳 Step 2: Payment Setup (Razorpay)

### 2.1 Create Razorpay Account
1. Go to [razorpay.com](https://razorpay.com)
2. Sign up for business account
3. Complete KYC verification (required for live payments)

### 2.2 Get API Keys
1. Go to Dashboard → Settings → API Keys
2. Generate new key (or use existing)
3. Copy `Key ID` and `Key Secret`

**Test Keys** (for testing):
- Start with `rzp_test_`
- No real money involved

**Live Keys** (for production):
- Start with `rzp_live_`
- Real payments enabled
- Requires KYC completion

### 2.3 Setup Webhook (Optional but recommended)
1. Go to Dashboard → Settings → Webhooks
2. Add new webhook URL: `https://your-backend.onrender.com/api/payment/webhook`
3. Select events: `payment.captured`, `payment.failed`
4. Copy webhook secret

### 2.4 Enable Withdrawals
1. Complete bank account verification
2. Add bank account details in Dashboard → Settings → Bank Account
3. Enable settlements

---

## 🖥️ Step 3: Backend Deployment (Render)

### 3.1 Create Render Account
1. Go to [render.com](https://render.com)
2. Sign up with GitHub

### 3.2 Create Web Service
1. Click "New" → "Web Service"
2. Connect your GitHub repository
3. Configure:
   - **Name**: `meetspace-api`
   - **Region**: Choose closest to your users
   - **Branch**: `main`
   - **Root Directory**: `backend`
   - **Runtime**: `Node`
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`

### 3.3 Add Environment Variables
In Render dashboard, add these environment variables:

| Key | Value |
|-----|-------|
| `NODE_ENV` | `production` |
| `PORT` | `5000` |
| `MONGO_URI` | Your MongoDB connection string |
| `JWT_SECRET` | Generate: `openssl rand -hex 32` |
| `RAZORPAY_KEY_ID` | `rzp_live_xxxxxxx` |
| `RAZORPAY_KEY_SECRET` | Your Razorpay secret |
| `GEMINI_API_KEY` | Your Google AI key |
| `FRONTEND_URL` | `https://meetspace.vercel.app` |
| `SUPER_ADMIN_NAME` | `Hubba Gamer` |
| `SUPER_ADMIN_EMAIL` | `hubbagamer2010@gmail.com` |
| `SUPER_ADMIN_PASSWORD` | `Hubba@2010` |

### 3.4 Deploy
1. Click "Create Web Service"
2. Wait for deployment (5-10 minutes)
3. Note your backend URL: `https://meetspace-api.onrender.com`

### 3.5 Verify Deployment
Visit: `https://meetspace-api.onrender.com/health`

Should return:
```json
{
  "status": "ok",
  "message": "MeetSpace API is running",
  "environment": "production"
}
```

---

## 🌐 Step 4: Frontend Deployment (Vercel)

### 4.1 Create Vercel Account
1. Go to [vercel.com](https://vercel.com)
2. Sign up with GitHub

### 4.2 Import Project
1. Click "Add New" → "Project"
2. Import your GitHub repository
3. Configure:
   - **Framework Preset**: Vite
   - **Root Directory**: `./` (or `frontend` if separate)
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`

### 4.3 Add Environment Variables
In Vercel project settings, add:

| Key | Value |
|-----|-------|
| `VITE_DEMO_MODE` | `false` |
| `VITE_API_URL` | `https://meetspace-api.onrender.com` |
| `VITE_SOCKET_URL` | `https://meetspace-api.onrender.com` |
| `VITE_RAZORPAY_KEY_ID` | `rzp_live_xxxxxxx` |
| `VITE_APP_URL` | `https://meetspace.vercel.app` |

### 4.4 Deploy
1. Click "Deploy"
2. Wait for deployment (2-5 minutes)
3. Your site is live at: `https://meetspace.vercel.app`

---

## 🌍 Step 5: Custom Domain Setup (Optional)

### 5.1 Buy Domain
Purchase from:
- Namecheap
- GoDaddy
- Google Domains
- Cloudflare

Recommended: `meetspace.com` or `meetspace.io`

### 5.2 Connect to Vercel
1. In Vercel project → Settings → Domains
2. Add your domain: `meetspace.com`
3. Add DNS records as shown by Vercel
4. Wait for SSL certificate (automatic)

### 5.3 Update Environment Variables
Update `VITE_APP_URL` to your custom domain:
```
VITE_APP_URL=https://meetspace.com
```

Update backend `FRONTEND_URL`:
```
FRONTEND_URL=https://meetspace.com
```

---

## ✅ Step 6: Final Verification

### 6.1 Test User Flow
1. ✅ Visit homepage
2. ✅ Sign up with new account
3. ✅ Login
4. ✅ Create meeting
5. ✅ Join meeting
6. ✅ Test video/audio
7. ✅ Test chat
8. ✅ Test recording

### 6.2 Test Payment Flow
1. ✅ Go to Pricing page
2. ✅ Select Pro plan
3. ✅ Complete Razorpay checkout
4. ✅ Verify subscription activated
5. ✅ Test premium features

### 6.3 Test Admin Panel
1. ✅ Login as Super Admin
2. ✅ View dashboard stats
3. ✅ Manage users
4. ✅ View payments
5. ✅ Test withdrawal request

---

## 💰 Step 7: Enable Real Earnings

### 7.1 Razorpay Settlement
- Payments settle to your bank account automatically
- Default: T+2 (2 business days)
- Can enable instant settlements (fees apply)

### 7.2 Monitor Revenue
- Use Admin Dashboard → Analytics
- View daily/monthly revenue
- Track subscription growth

### 7.3 Withdraw Funds
- Admin Panel → Withdraw
- Enter bank details
- Request withdrawal
- Funds transfer in 1-3 business days

---

## 🔒 Security Checklist

- [ ] Use strong JWT_SECRET (32+ characters)
- [ ] Use HTTPS everywhere
- [ ] Rate limiting enabled on backend
- [ ] CORS configured correctly
- [ ] Database user has minimal required permissions
- [ ] Razorpay webhook signature verification enabled
- [ ] Regular security updates

---

## 🐛 Troubleshooting

### "Failed to fetch" Error
- Check backend URL is correct
- Verify backend is running (check `/health`)
- Check CORS settings

### Payment Not Working
- Verify Razorpay keys (test vs live)
- Check KYC status
- Verify webhook URL

### MongoDB Connection Error
- Check connection string
- Verify IP whitelist (0.0.0.0/0)
- Check username/password

### Socket Connection Error
- Verify SOCKET_URL matches API_URL
- Check WebSocket support on hosting

---

## 📞 Support

For deployment issues:
- Check Render logs for backend errors
- Check Vercel logs for frontend errors
- Check browser console for client errors

---

## 🎉 Congratulations!

Your MeetSpace is now LIVE with:
- ✅ Real users
- ✅ Real video meetings
- ✅ Real payments
- ✅ Real revenue

Start promoting and earning! 💰
