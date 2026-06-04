# Local Installation & Setup Guide

This guide walks you through setting up AnonConnect for local development.

---

## 1. Prerequisites

Make sure you have the following installed:
- **Node.js** (v18.x or v20.x recommended)
- **npm** (v9.x or later)
- **MongoDB** (running locally on port `27017` or a MongoDB Atlas cloud URI)

---

## 2. Directory Structure

Ensure your workspace is structured as follows:
```text
anonymous-chat/ (or AnonConnect/)
├── backend/
├── frontend/
└── docker-compose.yml
```

---

## 3. Backend Setup

1. **Navigate to the backend directory**:
   ```bash
   cd backend
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Configure Environment Variables**:
   Create a `.env` file in the `backend/` directory:
   ```env
   PORT=5001
   MONGODB_URI=mongodb://localhost:27017/anonconnect
   JWT_SECRET=anonconnect_development_secret_key_98765
   FRONTEND_URL=http://localhost:3000
   ```

4. **Run in development mode** (hot-reloads on TypeScript changes):
   ```bash
   npm run dev
   ```
   The backend will start and output:
   `Successfully connected to MongoDB.`
   `AnonConnect Backend running on port 5001`

---

## 4. Frontend Setup

1. **Navigate to the frontend directory**:
   ```bash
   cd ../frontend
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Configure Environment Variables**:
   Create a `.env.local` file in the `frontend/` directory:
   ```env
   NEXT_PUBLIC_BACKEND_URL=http://localhost:5001
   ```

4. **Run in development mode**:
   ```bash
   npm run dev
   ```
   Open your browser and navigate to `http://localhost:3000`.

---

## 5. Local Testing Flow

1. Open a browser window at `http://localhost:3000`.
2. Add some interests (e.g. `gaming, music`), select **Text Chat** or **Video Chat**, solve the anti-spam CAPTCHA math puzzle, and join the queue.
3. Open a second **incognito/private** window or use a different browser (to simulate a different device fingerprint) and navigate to `http://localhost:3000`.
4. Join the queue with similar interests.
5. The matchmaking service will automatically pair the sessions, trigger a confetti burst, and open the chat window!
