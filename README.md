# AnonConnect - Anonymous Stranger Chat Platform

AnonConnect is a premium, full-stack anonymous stranger chat platform inspired by Omegle. Built with cutting-edge web technologies, it supports real-time text, voice, and video chat, interest-based matchmaking, real-time message translation, and AI-driven content moderation.

---

## 🚀 Key Features

1. **Anonymous Text Chat**: Real-time messaging with typing indicators, emoji keyboard, and auto-scrolling log panes.
2. **Random & Interest-Based Matchmaking**: High-performance matchmaking queue. Pairs strangers instantly based on shared interest tags, preferences, locations, and languages.
3. **WebRTC Voice & Video Calls**: P2P audio/video streaming, camera/mic toggles, and screen-sharing capabilities.
4. **AI Moderation & Trust Scores**: Immediate toxicity filters scan messages to block profanity or scams. Abusive behavior lowers reputation trust ratings, resulting in auto shadow-bans.
5. **Anti-Spam CAPTCHA Gateway**: Captcha checks prior to queue entry to prevent bot loops.
6. **Real-Time Translation**: Toggle translation options to convert incoming text messages into preferred languages.
7. **DevOps Ready**: Built in TypeScript, fully dockerized, and ready to deploy.

---

## 🛠️ Technology Stack

### Frontend
- **Framework**: Next.js 15 (App Router) + React 19 + TypeScript
- **Styling**: Tailwind CSS v4 + Framer Motion (animations) + Lucide Icons
- **State Management**: Zustand
- **Websockets**: Socket.IO Client

### Backend
- **Framework**: Node.js + Express.js + TypeScript
- **Websockets & Signaling**: Socket.IO
- **Database**: MongoDB Atlas + Mongoose ODM
- **Security**: Helmet, Rate Limiters, JWT, IP/Fingerprint blacklist

---

## 📁 Repository Layout

```text
AnonConnect/
├── backend/            # Express, Node, Socket.IO Signaling, MongoDB Models
│   ├── src/
│   │   ├── config/     # DB connections
│   │   ├── controllers/# Session and moderation handlers
│   │   ├── middleware/ # Auth, rateLimit, and error handlers
│   │   ├── models/     # MongoDB schemas
│   │   ├── routes/     # Express route handlers
│   │   ├── services/   # Matchmaker, translation, and moderation services
│   │   ├── sockets/    # WebSockets event router
│   │   └── server.ts   # Entry point
│   └── tsconfig.json
│
├── frontend/           # Next.js SPA
│   ├── app/            # App router paths (Page, Layout)
│   ├── components/     # UI screens (Landing, Queue, Chat, Banned)
│   ├── lib/            # Fingerprint and storage utilities
│   ├── store/          # Zustand state store
│   └── types/          # TS Interfaces
│
├── docs/               # In-depth Guides
│   ├── api.md          # REST Endpoints & Socket Events
│   ├── architecture.md # System flow, Matchmaker, WebRTC designs
│   ├── installation.md # Local development setup
│   └── deployment.md   # Docker & cloud hostings (Vercel, Render)
├── docker-compose.yml  # Orchestrates containers
└── README.md
```

---

## 🏁 Quick Start (Local Run)

For detailed step-by-step instructions, view the [Installation Guide](file:///Users/rajeshkumarsenapati/Desktop/WEBTEST/AnonConnect/docs/installation.md).

1. **Spin up database and server endpoints** (Backend):
   ```bash
   cd backend
   npm install
   npm run dev
   ```
2. **Launch client web application** (Frontend):
   ```bash
   cd ../frontend
   ```
3. Create `.env.local` containing `NEXT_PUBLIC_BACKEND_URL=http://localhost:5001`.
4. Install and run:
   ```bash
   npm install
   npm run dev
   ```
5. Open `http://localhost:3000` in two browser windows (one in private/incognito mode) to test matching!

---

## 📖 Documentation Reference

- **[System Architecture Documentation](file:///Users/rajeshkumarsenapati/Desktop/WEBTEST/AnonConnect/docs/architecture.md)**
- **[REST API & WebSockets Event Docs](file:///Users/rajeshkumarsenapati/Desktop/WEBTEST/AnonConnect/docs/api.md)**
- **[Local Installation Setup](file:///Users/rajeshkumarsenapati/Desktop/WEBTEST/AnonConnect/docs/installation.md)**
- **[Cloud Deployment Instructions](file:///Users/rajeshkumarsenapati/Desktop/WEBTEST/AnonConnect/docs/deployment.md)**
