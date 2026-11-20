# Environment Variables Configuration Guide

This guide documents all environment variables needed for the Sales AYG monorepo.

---

## Backend (NestJS API)

**Location:** `/backend/.env`

### Database Configuration
```env
DATABASE_HOST=localhost        # PostgreSQL server host
DATABASE_PORT=5432            # PostgreSQL server port
DATABASE_USER=postgres         # PostgreSQL user
DATABASE_PASSWORD=postgres     # PostgreSQL password
DATABASE_NAME=sales-ayg        # Database name
```

**Default PostgreSQL Setup (macOS/Linux):**
```bash
# Check if PostgreSQL is running
psql --version

# Create database
createdb sales-ayg

# Test connection
psql -h localhost -U postgres -d sales-ayg
```

### JWT Authentication
```env
JWT_SECRET=your-secret-key-here             # Secret key for JWT signing
JWT_EXPIRATION=24h                          # Token expiration time
```

### Server Configuration
```env
NODE_ENV=development          # development | production | test
PORT=3020                     # Backend API port
```

### WebSocket (Socket.io)
```env
WEBSOCKET_CORS_ORIGIN=http://localhost:3001    # Frontend URL for CORS
WEBSOCKET_CORS_CREDENTIALS=true                # Allow credentials in WebSocket
```

### Media Storage
```env
STORAGE_STRATEGY=cloudflare    # cloudflare | local
```

**If using Cloudflare R2:**
```env
R2_ACCOUNT_ID=your-account-id
R2_ENDPOINT=https://xxx.r2.cloudflarestorage.com
R2_ACCESS_KEY_ID=your-access-key
R2_SECRET_ACCESS_KEY=your-secret-key
R2_BUCKET_NAME=your-bucket-name
R2_PUBLIC_URL=https://your-public-domain.com
```

**If using Local Storage:**
```env
LOCAL_STORAGE_PATH=./public/uploads
```

### Email Notifications (for multi-channel delivery)
```env
SMTP_HOST=smtp.gmail.com              # SMTP server
SMTP_PORT=587                         # SMTP port
SMTP_USER=your-email@gmail.com        # Email account
SMTP_PASSWORD=your-app-password       # App password
SMTP_FROM=noreply@sales-ayg.com      # From email address
```

### URLs
```env
FRONTEND_URL=http://localhost:3001     # Web admin frontend
API_URL=http://localhost:3020          # Backend API
MOBILE_APP_URL=sales-ayg://            # Mobile app deeplink
```

### Commission goal alerts

```bash
# Desactiva la revisión periódica que avisa a los administradores cuando un vendedor
# va bajo la mitad de su meta pasada la mitad del mes. Siempre desactivada en pruebas.
DISABLE_GOAL_ALERTS=false
```

Ver [COMISIONES.md](COMISIONES.md).

### Logging
```env
LOG_LEVEL=debug                        # debug | info | warn | error
```

---

## Web Admin (Next.js)

**Location:** `/web-admin/.env.local`

### NextAuth Configuration
```env
NEXTAUTH_SECRET=your-nextauth-secret-key     # Secret for encrypting sessions
NEXTAUTH_URL=http://localhost:3001            # NextAuth callback URL
NEXTAUTH_DEBUG=false                          # Enable NextAuth debug logs
```

### Backend API Connection
```env
NEXT_PUBLIC_API_URL=http://localhost:3020     # Backend API URL
NEXT_PUBLIC_API_TIMEOUT=30000                 # Request timeout in ms
```

### WebSocket Configuration
```env
NEXT_PUBLIC_WEBSOCKET_URL=ws://localhost:3020/notifications
NEXT_PUBLIC_WEBSOCKET_AUTO_CONNECT=true       # Auto-connect on app load
```

### OAuth Providers (optional)
```env
GOOGLE_CLIENT_ID=your-google-client-id
GOOGLE_CLIENT_SECRET=your-google-client-secret

GITHUB_ID=your-github-app-id
GITHUB_SECRET=your-github-app-secret
```

### URLs
```env
NEXT_PUBLIC_FRONTEND_URL=http://localhost:3001
NEXT_PUBLIC_BACKEND_URL=http://localhost:3020
```

### Feature Flags
```env
NEXT_PUBLIC_ENABLE_NOTIFICATIONS=true         # Enable notification system
NEXT_PUBLIC_ENABLE_WEBSOCKET=true             # Enable WebSocket real-time
NEXT_PUBLIC_ENABLE_REAL_TIME_UPDATES=true    # Enable real-time data updates
```

### Debug
```env
NEXT_PUBLIC_DEBUG_MODE=false                  # Client-side debug mode
NEXTAUTH_DEBUG=false                          # NextAuth debug logs
```

---

## Mobile App (React Native + Expo)

**Location:** `/mobile-seller/.env`

### API Configuration
```env
EXPO_PUBLIC_API_URL=http://localhost:3020     # Backend API URL (development)
EXPO_PUBLIC_ANDROID_API_URL=http://10.0.2.2:3020  # Android emulator (use 10.0.2.2 for host)
EXPO_PUBLIC_API_TIMEOUT=30000                 # Request timeout in ms
EXPO_PUBLIC_USE_ANDROID_IP=false              # Force Android IP when true
```

### WebSocket Configuration
```env
EXPO_PUBLIC_WEBSOCKET_URL=ws://localhost:3020/notifications
EXPO_PUBLIC_ANDROID_WEBSOCKET_URL=ws://10.0.2.2:3020/notifications
EXPO_PUBLIC_WEBSOCKET_AUTO_CONNECT=true       # Auto-connect on app load
```

### Authentication
```env
EXPO_PUBLIC_AUTH_SCHEME=sales-ayg://          # Deep link scheme
EXPO_PUBLIC_AUTH_DEEP_LINK_SCHEME=sales-ayg   # Deep link scheme for auth
```

### Token Storage Keys
```env
EXPO_PUBLIC_TOKEN_STORAGE_KEY=@sales_ayg_auth_token   # AsyncStorage key for JWT
EXPO_PUBLIC_USER_STORAGE_KEY=@sales_ayg_user          # AsyncStorage key for user data
```

### URLs
```env
EXPO_PUBLIC_BACKEND_URL=http://localhost:3020
EXPO_PUBLIC_APP_URL=sales-ayg://
```

### Feature Flags
```env
EXPO_PUBLIC_ENABLE_NOTIFICATIONS=true         # Enable notification system
EXPO_PUBLIC_ENABLE_WEBSOCKET=true             # Enable WebSocket real-time
EXPO_PUBLIC_ENABLE_REAL_TIME_UPDATES=true    # Enable real-time data updates
```

### Development Tools
```env
EXPO_PUBLIC_USE_LOCALHOST=true                # Use localhost for development
EXPO_PUBLIC_USE_NGROK=false                   # Use ngrok for tunnel
EXPO_NGROK_AUTHTOKEN=your-ngrok-auth-token   # Ngrok authentication token
```

### Debug
```env
EXPO_PUBLIC_DEBUG_MODE=false                  # Enable debug mode
EXPO_PUBLIC_LOG_LEVEL=info                    # info | debug | warn | error
```

---

## Environment Setup Instructions

### 1. Development Setup

```bash
# Backend
cd backend
cp .env.example .env
# Edit .env with your local database credentials

# Web Admin
cd web-admin
cp .env.example .env.local
# Edit .env.local with development URLs

# Mobile
cd mobile-seller
cp .env.example .env
# Edit .env with Android emulator IP if needed
```

### 2. Production Setup

For production:

1. **Use strong secrets:**
   ```bash
   # Generate JWT_SECRET
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   
   # Generate NEXTAUTH_SECRET
   openssl rand -base64 32
   ```

2. **Set environment variables in:**
   - Backend: Environment variables via deployment platform
   - Web Admin: Environment variables via Vercel/hosted platform
   - Mobile: Build-time variables or EAS secrets

3. **Database:**
   - Use managed MySQL (AWS RDS, Google Cloud SQL, etc.)
   - Update DATABASE_HOST, DATABASE_USER, DATABASE_PASSWORD

4. **CloudFlare R2:**
   - Create R2 bucket
   - Generate API tokens
   - Update R2_* variables

5. **SMTP:**
   - Configure email service
   - Update SMTP_* variables

---

## Quick Reference

| Service | Port | URL |
|---------|------|-----|
| Backend API | 3020 | http://localhost:3020 |
| Web Admin | 3001 | http://localhost:3001 |
| Mobile App | - | sales-ayg:// |
| WebSocket | 3020 | ws://localhost:3020/notifications |

---

## Troubleshooting

### "Cannot connect to database"
- Verify PostgreSQL is running: `psql -h localhost -U postgres -d postgres`
- Check DATABASE_HOST, DATABASE_PORT, DATABASE_USER, DATABASE_PASSWORD
- Verify database exists: `psql -h localhost -U postgres -l | grep sales-ayg`
- If database doesn't exist: `createdb -h localhost -U postgres sales-ayg`

### "WebSocket connection failed"
- Verify WEBSOCKET_CORS_ORIGIN matches your frontend URL
- Check NEXT_PUBLIC_WEBSOCKET_URL is correct

### "Android emulator can't reach backend"
- Use `10.0.2.2` for Android emulator instead of `localhost`
- Set EXPO_PUBLIC_USE_ANDROID_IP=true

### "JWT token invalid"
- Ensure JWT_SECRET is same in backend and frontend (if applicable)
- Verify JWT_EXPIRATION is suitable

---

## Security Notes

⚠️ **NEVER commit `.env` files to git**
- Use `.env.example` as template
- Add `.env` to `.gitignore`
- Rotate secrets regularly in production
- Use environment variables managed by your hosting platform
