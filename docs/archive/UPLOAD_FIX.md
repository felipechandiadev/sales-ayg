# File Upload Debugging - Action Plan

## What Just Changed

1. **Backend Controller** (`/backend/src/modules/media/presentation/media.controller.ts`)
   - Fixed FormData field parsing: Now using `@Body('entityType')` and `@Body('entityId')` instead of trying to parse as DTO
   - Added health check endpoint (`GET /media/health`) to verify backend is running
   - Enhanced error logging to show exactly what's happening at each step

2. **Web-Seller Hook** (`/web-seller/src/features/nueva-venta/hooks/useCreateNotaVenta.ts`)
   - Added initial backend health check before attempting uploads
   - Improved error messages with actual HTTP status/response details
   - Better logging to debug FormData construction and response parsing

3. **Debug Guide** (`/backend/UPLOAD_DEBUG.md`)
   - Complete troubleshooting guide for file upload issues
   - curl commands to test endpoints manually
   - Common issues and solutions

## Your Action Steps

### 1️⃣ Restart Backend Server

Make sure you're running the latest code:

```bash
cd /Users/felipe/dev/sales-ayg/backend
npm run start:dev
```

Watch for these logs when starting:
```
Server listening on http://localhost:3020
WebSocket server available at ws://localhost:3020
```

### 2️⃣ Test Health Endpoint in Terminal

Verify backend is responsive:

```bash
curl http://localhost:3020/media/health
```

Should return:
```json
{"status":"ok","service":"media","timestamp":"2025-..."}
```

If this fails → backend not running or wrong port

### 3️⃣ Try Upload Again in Web-Seller

Open web-seller at `http://localhost:3000/nueva-venta`:
1. Select a customer
2. Try to upload a file
3. Check browser console (F12 → Console tab)

Look for logs like:
```
[useCreateNotaVenta] Backend is accessible ✓
[useCreateNotaVenta] Uploading: {file: 'test.pdf', size: 2048, ...}
[useCreateNotaVenta] Upload response: {status: 200, statusText: 'OK', ...}
```

### 4️⃣ Share Backend Logs

When you attempt upload, backend terminal should show:

✅ **Good logs** (success):
```
[MediaController] POST /upload {
  fileName: 'test.pdf',
  mimeType: 'application/pdf',
  size: 2048,
  entityType: 'sale-order',
  entityId: '550e8400...'
}
[MediaController] File uploaded successfully: abc-123-def
```

❌ **Bad logs** (errors):
```
[MediaController] POST /upload { ... }
[MediaController] Upload error: Error: entityType and entityId are required
```

Copy the relevant error from backend logs and share with details about:
- What error message appears?
- What is the status code shown in browser console?
- Are you getting logs in backend at all?

### 5️⃣ Manual curl Test (Optional)

If you want to test the endpoint directly:

```bash
# First, get a test file ready
echo "test content" > /tmp/test.txt

# Test upload (replace with real token from your browser)
curl -X POST http://localhost:3020/media/upload \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  -F "file=@/tmp/test.txt" \
  -F "entityType=sale-order" \
  -F "entityId=550e8400-e29b-41d4-a716-446655440000" \
  -v
```

The `-v` flag shows request/response headers which helps diagnose auth issues.

---

## Expected Behavior After Fix

**Ideal flow:**
1. User uploads file in web-seller
2. Frontend shows health check: `Backend is accessible ✓`
3. File uploads showing filename, size, type
4. Response shows media ID
5. Note is created with file attachment
6. Backend logs show successful upload
7. User sees confirmation message

**If still failing:**
Share:
- Backend terminal output (what do you see?)
- Browser console output (F12 → Console)
- Network tab in DevTools (what's the HTTP response?)
- Error message from web-seller UI

---

## Quick Reference

| What to Check | How | Expected |
|--|--|--|
| Backend Running | `curl http://localhost:3020/media/health` | `{"status":"ok"...}` |
| Authorization | Browser DevTools → Application → Cookies | `next-auth.session-token` exists |
| FormData Parsing | Backend logs when uploading | Shows entityType and entityId |
| Upload Success | Browser console | `File uploaded successfully: [id]` |
| API Response | Network tab → media/upload → Response | `{"id": "...", "fileName": "..."}` |

---

## Next Steps When You're Ready

Once uploads work:
1. Files will be stored in Cloudflare R2 (or local `/public/uploads` as fallback)
2. Media records will be saved in database
3. Sale order notes will link to media files
4. Complete end-to-end: file → media → note creation

Let me know what errors you see and we'll fix them! 🚀
