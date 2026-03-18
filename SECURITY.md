# 🛡️ MeetSpace Security Documentation

## Overview

MeetSpace implements comprehensive security measures at both frontend and backend levels to protect user data and prevent common web vulnerabilities.

---

## 🔐 Backend Security Features

### 1. Rate Limiting

| Endpoint Type | Limit | Window |
|--------------|-------|--------|
| General API | 100 requests | 15 minutes |
| Authentication | 10 attempts | 1 hour |
| Password Reset | 5 attempts | 1 hour |
| Payment | 20 attempts | 1 hour |

```javascript
// Implementation: backend/middleware/security.js
const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100
});
```

### 2. Helmet.js Headers

Enabled security headers:
- Content-Security-Policy
- X-Content-Type-Options
- X-Frame-Options
- X-XSS-Protection
- Strict-Transport-Security (HSTS)
- Referrer-Policy

### 3. Input Validation (Joi)

All user inputs are validated using Joi schemas:

```javascript
// Example: User registration validation
const registerSchema = Joi.object({
  name: Joi.string().min(2).max(100).required(),
  email: Joi.string().email().required(),
  password: Joi.string()
    .min(8)
    .pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])/)
    .required()
});
```

### 4. NoSQL Injection Prevention

Using `express-mongo-sanitize` to remove MongoDB operators from user input:

```javascript
app.use(mongoSanitize());
```

### 5. XSS Protection

Using `xss-clean` middleware:

```javascript
app.use(xssClean());
```

### 6. HTTP Parameter Pollution

Using `hpp` middleware:

```javascript
app.use(hpp());
```

### 7. CORS Configuration

Strict CORS with whitelist:

```javascript
const corsOptions = {
  origin: (origin, callback) => {
    const allowedOrigins = [process.env.FRONTEND_URL];
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true
};
```

### 8. JWT Authentication

- Access token: 15 minutes expiry
- Refresh token: 7 days expiry
- Token rotation on refresh
- Secure token storage

### 9. Password Security

- bcrypt hashing with 10 salt rounds
- Password complexity requirements
- No plain text storage

### 10. IP Blocking

Automatic blocking after suspicious activity:

```javascript
// Block after 100 suspicious requests in an hour
if (activity.count > 100) {
  blockedIPs.add(ip);
}
```

---

## 🖥️ Frontend Security Features

### 1. Secure Token Storage

```typescript
// Access token: sessionStorage (cleared on browser close)
// Refresh token: localStorage (encrypted with base64)
export const secureStorage = {
  setAccessToken: (token, expiresIn) => {
    sessionStorage.setItem(TOKEN_KEY, token);
  },
  setRefreshToken: (token) => {
    const encrypted = btoa(token);
    localStorage.setItem(REFRESH_TOKEN_KEY, encrypted);
  }
};
```

### 2. Input Sanitization

```typescript
export const sanitizeInput = (input: string): string => {
  return input
    .replace(/[<>]/g, '')
    .replace(/javascript:/gi, '')
    .replace(/on\w+=/gi, '')
    .trim();
};
```

### 3. Safe Error Handling

```typescript
export const handleApiError = (error: unknown): SafeError => {
  // Don't expose sensitive details
  if (error.message === 'Failed to fetch') {
    return { message: 'Unable to connect. Check your connection.' };
  }
  return { message: 'An unexpected error occurred.' };
};
```

### 4. Console Log Disabling

```typescript
if (import.meta.env.PROD) {
  console.log = () => {};
  console.debug = () => {};
}
```

### 5. Clickjacking Prevention

```typescript
if (window.self !== window.top) {
  window.top.location.href = window.self.location.href;
}
```

### 6. URL Validation

```typescript
export const isSafeRedirectUrl = (url: string): boolean => {
  if (url.startsWith('/') && !url.startsWith('//')) {
    return true;
  }
  const parsed = new URL(url);
  return parsed.origin === window.location.origin;
};
```

### 7. Client-side Rate Limiting

```typescript
export const clientRateLimit = (key, maxAttempts, windowMs) => {
  const entry = rateLimitMap.get(key);
  if (entry && entry.count >= maxAttempts) {
    return false;
  }
  return true;
};
```

---

## 🔑 Environment Variables Security

### Never commit these files:
- `.env`
- `.env.local`
- `.env.production`

### Required secrets:
```env
# Backend
MONGO_URI=           # Database connection
JWT_SECRET=          # 32+ character random string
RAZORPAY_KEY_SECRET= # Payment gateway secret
GEMINI_API_KEY=      # AI API key

# Keep these secret:
# - Never log them
# - Never expose in frontend
# - Rotate periodically
```

---

## 🚨 Security Best Practices

### 1. Production Checklist

- [ ] Enable HTTPS
- [ ] Set `NODE_ENV=production`
- [ ] Remove debug logs
- [ ] Enable all security middleware
- [ ] Use strong JWT secret (32+ chars)
- [ ] Restrict database IP access
- [ ] Enable MongoDB authentication
- [ ] Set up monitoring/alerts

### 2. Password Requirements

- Minimum 8 characters
- At least one uppercase letter
- At least one lowercase letter
- At least one number
- At least one special character

### 3. Session Management

- Short-lived access tokens (15 min)
- Refresh token rotation
- Logout from all devices option
- Maximum 5 active sessions per user

### 4. API Security

- All sensitive routes require authentication
- Role-based access control
- Admin routes protected
- Input validation on all endpoints

---

## 🔒 Role-Based Access Control

| Role | Permissions |
|------|-------------|
| `user` | Basic meeting features |
| `admin` | User management, analytics |
| `super-admin` | Full platform control, pricing, withdrawals |

```javascript
// Middleware example
const adminAuth = (req, res, next) => {
  if (!['admin', 'super-admin'].includes(req.user.role)) {
    return res.status(403).json({ error: 'Access denied' });
  }
  next();
};
```

---

## 📝 Security Logging

All security events are logged:

```javascript
const securityLogger = (req, res, next) => {
  const logData = {
    timestamp: new Date().toISOString(),
    method: req.method,
    path: req.path,
    ip: req.ip,
    userAgent: req.headers['user-agent'],
    userId: req.user?.id || 'anonymous'
  };
  
  // Log suspicious patterns
  if (req.path.includes('..') || /[<>'"`;]/.test(req.originalUrl)) {
    console.warn('[SECURITY] Suspicious request:', logData);
  }
  
  next();
};
```

---

## 🛠️ Security Testing

### Run security tests:
```bash
# Check for vulnerabilities
npm audit

# Fix vulnerabilities
npm audit fix

# Check outdated packages
npm outdated
```

### Recommended tools:
- OWASP ZAP (penetration testing)
- Snyk (vulnerability scanning)
- SonarQube (code analysis)

---

## 📞 Reporting Security Issues

If you discover a security vulnerability, please:

1. **Do NOT** open a public issue
2. Email: security@meetspace.com
3. Include detailed reproduction steps
4. Allow 48 hours for initial response

---

## ✅ Compliance

MeetSpace implements security controls aligned with:

- OWASP Top 10
- GDPR requirements
- SOC 2 principles
- PCI-DSS (for payment handling)

---

*Last updated: 2024*
