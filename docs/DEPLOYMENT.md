# RaahX Production Deployment Guide

This guide covers deploying **RaahX** using **MongoDB Atlas** (Database), **Render** (Node.js/Express Backend), and **Vercel** (React + Vite Frontend).

---

## 1. MongoDB Atlas Production Checklist
1. Ensure your cluster (`smart_placement_tracker`) has a dedicated database user with least-privilege read/write access.
2. Under **Network Access**, allow Render's outbound IPs (or `0.0.0.0/0` paired with strong credentials and TLS).
3. Run index synchronization against production before going live:
   ```powershell
   npm run verify:schemas
   ```

---

## 2. Backend Deployment on Render
1. Push the `raahx` repository to GitHub (verify `.env` and `backend/uploads/*` are ignored by `.gitignore`).
2. In Render, click **New → Web Service** (or **New → Blueprint** using [`render.yaml`](file:///C:/Users/Shubham%20Sharma/.gemini/antigravity/scratch/raahx/render.yaml)):
   - **Root Directory:** `backend`
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Health Check Path:** `/api/health`
3. Configure **Environment Variables** in Render:
   - `NODE_ENV=production`
   - `PORT=5000`
   - `MONGODB_URI=<your-atlas-srv-connection-string>`
   - `CLIENT_URL=https://<your-vercel-app>.vercel.app`
   - `JWT_SECRET=<64-char-random-hex>`
   - `JWT_REFRESH_SECRET=<different-64-char-random-hex>`
   - `JWT_EXPIRES_IN=15m`
   - `JWT_REFRESH_EXPIRES_IN=7d`
   - `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `EMAIL_FROM` *(for Nodemailer emails)*
4. Bootstrap your initial Admin/TPO account securely via Render Shell (or locally pointing `.env` to Atlas once):
   ```bash
   npm run setup:admin
   ```

> **Note on File Storage:** Render's free ephemeral disk clears local files on redeploy. For long-term production resume/logo persistence across container restarts, attach a Render Persistent Disk mounted at `backend/uploads` or swap `uploadMiddleware.js` to S3/Cloudinary.

---

## 3. Frontend Deployment on Vercel
1. In Vercel, click **Add New → Project** and import your GitHub repository.
2. Configure **Project Settings**:
   - **Root Directory:** `frontend`
   - **Framework Preset:** `Vite`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
3. Add **Environment Variable**:
   - `VITE_API_URL=https://<your-render-backend>.onrender.com/api`
4. [`frontend/vercel.json`](file:///C:/Users/Shubham%20Sharma/.gemini/antigravity/scratch/raahx/frontend/vercel.json) is already included so client-side React Router routes rewrite cleanly to `/index.html`.
5. Update `CLIENT_URL` in Render to match your exact live Vercel URL (`https://...vercel.app`) so HTTP-only refresh cookies (`SameSite=None; Secure`) work across domains.

