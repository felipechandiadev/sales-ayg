# Debugging File Upload Issues

## Step 1: Verify Backend Server is Running

Check if backend is responding at health endpoint:

```bash
curl -X GET http://localhost:3020/media/health
```

Expected response:
```json
{"status":"ok","service":"media","timestamp":"2025-01-01T12:34:56.789Z"}
```

If this fails:
- Start backend: `cd backend && npm run start:dev`
- Wait for logs showing `Server listening on http://localhost:3020`

## Step 2: Test Upload Endpoint With Real JWT Token

First, get an access token by logging in via NextAuth or manually:

```bash
# Get session/token from browser developer tools:
# 1. Open web-seller in browser
# 2. Open DevTools → Application → Cookies
# 3. Find `next-auth.session-token` or similar
# 4. Copy the token value
```

Then test upload with curl:

```bash
# Create a test file
echo "test content" > test.txt

# Upload with Authorization
curl -X POST http://localhost:3020/media/upload \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  -F "file=@test.txt" \
  -F "entityType=sale-order" \
  -F "entityId=550e8400-e29b-41d4-a716-446655440000"
```

Expected success response:
```json
{
  "id": "uuid-value",
  "fileName": "test.txt",
  "mimeType": "text/plain",
  "fileSize": 12,
  "fileUrl": "https://cloudflare.url/file OR /uploads/file"
}
```

## Step 3: Check Backend Logs

Watch backend terminal for errors:

```
[MediaController] POST /upload {
  fileName: 'test.txt',
  mimeType: 'text/plain',
  size: 12,
  entityType: 'sale-order',
  entityId: '550e8400-e29b-41d4-a716-446655440000'
}
[MediaController] File uploaded successfully: uuid-value
```

If you see errors like:
- `No file provided` → FileInterceptor not extracting file
- `entityType and entityId are required` → FormData fields not parsed
- `Error saving media` → Database or validation issue

## Step 4: Browser DevTools Network Tab

In web-seller, try uploading a file and check:

1. Open DevTools → Network tab
2. Filter by "Fetch/XHR"
3. Look for POST request to `.../media/upload`
4. Check:
   - **Request Headers**: Should have `Authorization: Bearer ...`
   - **Request Payload**: Should show FormData with file, entityType, entityId
   - **Response Status**: Should be 200 OK
   - **Response Body**: Should have media object with id

## Common Issues & Solutions

| Error | Cause | Solution |
|-------|-------|----------|
| `Upload failed: {}` | Empty error object | Check backend logs for actual error |
| 401 Unauthorized | Invalid/expired JWT | Re-login in web-seller |
| 400 Bad Request | Missing entityType/entityId | Check FormData construction |
| 500 Internal Server | Cloudflare or local storage error | Check `LocalStorageService` path permissions |
| CORS Error | Backend CORS not allowing frontend origin | Backend/main.ts CORS config |

## Test Form Data Construction

In browser console, verify FormData is built correctly:

```javascript
// Simulate what web-seller is doing
const formData = new FormData();
const file = new File(['test'], 'test.txt', { type: 'text/plain' });
formData.append('file', file);
formData.append('entityType', 'sale-order');
formData.append('entityId', '550e8400-e29b-41d4-a716-446655440000');

// Check contents
for (const [key, value] of formData) {
  console.log(`${key}:`, value instanceof File ? `File (${value.name})` : value);
}
```

## Enable Verbose Logging

Edit backend MediaController to add extra logging:

```typescript
console.log('[MediaController] Raw request body:', req.body);
console.log('[MediaController] Request content-type:', req.headers['content-type']);
console.log('[MediaController] Parsed file:', file);
```

Then re-build and restart backend to see more diagnostic info.
