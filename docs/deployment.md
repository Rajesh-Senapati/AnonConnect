# Production Deployment Guide

This document describes how to build, containerize, and deploy AnonConnect to production hosting environments.

---

## 1. Local Docker Containers (Orchestrated)

To spin up the entire application locally using Docker:

1. **Verify Docker and Docker Compose** are installed and running.
2. **Execute the Compose build**:
   ```bash
   docker-compose up --build
   ```
3. Docker will automatically build the Next.js static files, compile the Express server, provision a MongoDB database volume, and mount the services:
   - **Frontend**: `http://localhost:3000`
   - **Backend**: `http://localhost:5001`

---

## 2. Deploying the Backend to Render

Render is excellent for hosting Node.js and WebSocket services.

1. **Create a new Web Service** on Render and link your repository.
2. **Build Settings**:
   - **Root Directory**: `backend`
   - **Environment**: `Node`
   - **Build Command**: `npm install && npm run build`
   - **Start Command**: `npm run start`
3. **Environment Variables**: Add the following config values:
   - `NODE_ENV`: `production`
   - `PORT`: `10000` (Render binds automatically, or custom)
   - `MONGODB_URI`: *Your MongoDB Atlas Connection String*
   - `JWT_SECRET`: *A secure random secret key*
   - `FRONTEND_URL`: *Your Vercel URL (e.g. `https://anonconnect.vercel.app`)*
4. **WebSockets Configuration**: Render supports WebSockets out of the box, but ensure you disable Render's standard HTTP session timeout filters if you experience premature disconnects.

---

## 3. Deploying the Frontend to Vercel

Vercel is the native hosting platform for Next.js applications.

1. **Import the project** in Vercel.
2. **Build Settings**:
   - **Framework Preset**: `Next.js`
   - **Root Directory**: `frontend`
   - **Build Command**: `next build`
   - **Output Directory**: `.next`
3. **Environment Variables**:
   - `NEXT_PUBLIC_BACKEND_URL`: *Your Render Web Service URL (e.g. `https://anonconnect-api.onrender.com`)*
4. Click **Deploy**.

---

## 4. Production WebRTC (STUN/TURN) Configuration

Direct WebRTC Peer-to-Peer connections will fail in production if users are behind restrictive firewalls or symmetric NATs. To address this, configure a **TURN server**:

1. **Aquire TURN credentials** from a provider (e.g., Twilio Network Traversal, Xirsys, or build your own using Coturn).
2. **Configure client ICE servers** in `frontend/components/ChatRoom.tsx`:
   ```typescript
   const ICE_SERVERS = {
     iceServers: [
       { urls: 'stun:stun.l.google.com:19302' },
       {
         urls: 'turn:your-turn-domain.com:3478',
         username: 'your-turn-username',
         credential: 'your-turn-password'
       }
     ]
   };
   ```

---

## 5. Security & Optimization Checklist

- [ ] **SSL Certificates**: WebRTC APIs (`getUserMedia`) and Geolocation options **require** HTTPS secure origins. Ensure SSL is active on both frontend and backend.
- [ ] **Session Database Purge**: MongoDB Atlas handles the TTL indexes automatically. Ensure you don't write excessive data to messages collections to respect GDPR privacy compliance.
- [ ] **Redis Adapter for Socket.IO**: If you scale your backend horizontally across multiple Render instances, set up a Redis adapter to synchronize matchmaking events and queues across servers.
