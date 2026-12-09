# Production Deployment Guide — Creative Editor Academy

## 1. Environment Hardening
- Set `NODE_ENV=production` in `backend/.env`.
- Use a cryptographically strong 64-character `JWT_SECRET` and `COOKIE_SECRET`.
- Set `FRONTEND_URL` and `BACKEND_URL` to your HTTPS production domains (e.g., `https://creativeeditor.academy`).
- Configure live Razorpay credentials (`rzp_live_...`) and configure the Razorpay Dashboard webhook to point to `https://api.creativeeditor.academy/api/payments/webhook` with your `RAZORPAY_WEBHOOK_SECRET`.
- Configure SMTP (`SMTP_HOST`, `SMTP_USER`, `SMTP_PASS`) for password reset and notification emails.

## 2. Build Frontend
```bash
cd frontend
npm install
npm run build
```
This outputs a production static bundle in `frontend/dist/`.

## 3. Reverse Proxy (Nginx Example)
Serve `frontend/dist/` via Nginx and proxy `/api/` and `/uploads/` to the Node.js process on port `5000`:
```nginx
server {
    listen 443 ssl http2;
    server_name creativeeditor.academy;

    root /var/www/creative-editor-academy/frontend/dist;
    index index.html;

    client_max_body_size 250M;

    location /api/ {
        proxy_pass http://127.0.0.1:5000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    location /uploads/ {
        proxy_pass http://127.0.0.1:5000;
    }

    location / {
        try_files $uri $uri/ /index.html;
    }
}
```

## 4. Process Management (PM2)
```bash
cd backend
npm install --omit=dev
pm2 start src/server.js --name cea-api
pm2 save
```

## 5. MySQL Backups
Schedule daily `mysqldump` backups of `creative_editor_academy` and persist the `backend/uploads/` directory (or configure Cloudinary storage in production).
