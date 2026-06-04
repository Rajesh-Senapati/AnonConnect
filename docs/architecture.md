# AnonConnect System Architecture

AnonConnect is designed as a secure, anonymous, and low-latency stranger chat application. This document details the component layers, matchmaking queues, WebRTC signaling channels, AI filters, and database schemas.

---

## 1. System Overview

```mermaid
graph TD
    Client1[Client Browser 1] <--> |HTTPS / WSS| Server[Express + Socket.IO Server]
    Client2[Client Browser 2] <--> |HTTPS / WSS| Server
    Client1 <--> |WebRTC P2P Call| Client2
    Server <--> |Mongoose ODM| DB[(MongoDB Atlas)]
    Server <--> |In-Memory Queue| Matchmaker[Matchmaker Service]
```

### 1.1 Frontend
Built as a modern, lightweight Single Page Application (SPA) using **Next.js 15 (App Router)** and **React 19**:
- **Zustand**: Manages application states (sockets, WebRTC peer sessions, messaging logs, client settings).
- **Tailwind CSS v4 & Framer Motion**: Provides AMOLED-black dark styling, responsive layouts, and smooth animations.
- **Socket.IO Client**: Interacts with the backend server for messaging events and signaling.
- **WebRTC Client**: Initiates Peer-to-Peer media streams using standard browser media APIs.

### 1.2 Backend
A high-performance **Node.js & Express** application written in **TypeScript**:
- **Socket.IO**: Orchestrates signaling, text routing, queue additions, and typing states.
- **Matchmaker Service**: An in-memory queue manager that ranks waiting users.
- **Moderation Service**: Scans incoming text streams for toxicity/spam patterns and penalizes client trust scores.
- **Mongoose ODM**: Handles persistent session registration, report collection, and analytics tracking in MongoDB.

---

## 2. Core Operational Flows

### 2.1 Queue Matchmaking Algorithm
When a client joins the queue (`join_queue`):
1. The server loads the user's active report-based blocks.
2. The user is compared against all candidates currently waiting in the queue.
3. Candidates are excluded if:
   - They seek a different chat type (e.g. text vs video).
   - Either user has blocked/reported the other.
4. A compatibility score is computed:
   - **Common Interests**: `+15` points per matching tag.
   - **Same Language**: `+5` points.
   - **Same Country**: `+2` points.
5. The candidate with the highest score is matched. If scores are equal, the candidate who has waited longer is selected.
6. If no candidates exist, the user joins the queue.

### 2.2 WebRTC Peer-to-Peer Signaling
WebRTC enables high-fidelity audio/video streams directly between browsers:
- **Signaling Channel**: Socket.IO forwards SDP offers, answers, and ICE candidates between matched users.
- **Initiator Selection**: Since connections are peer-to-peer, the backend selects the caller and callee deterministically by comparing their stringified user IDs.
- **ICE Candidate Collection**: Clients gather public network routes using Google's public STUN servers, passing them to the signaling server.
- **Media Controls**: Stream tracks are modified locally (mute/disable video) or swapped (screen sharing via `getDisplayMedia`).

### 2.3 AI Moderation & Reputation
- **Toxicity Scan**: Every chat message is scanned for profanity, hate speech, spam links, and scraping patterns.
- **Trust Penalties**: If toxicity exceeds thresholds:
  - The message is marked `toxicityFlag: true` in the DB.
  - The user's reputation `trustScore` drops.
  - If the score falls below `20/100`, the user is **shadow-banned** (only allowed to match with other highly toxic or shadow-banned users).
- **Manual Reports**: Submitting a report pulls the last 15 messages from MongoDB as a snippet, saves it in a `Report` log for administrative audits, and terminates the room match.

---

## 3. Database Schema Layout

### 3.1 Users & Sessions
- **User**: Stores anonymous profile details, interests, location settings, and trust scores.
- **Session**: Tracks device fingerprints and IP addresses. Employs a TTL index that automatically purges inactive session logs after 24 hours.

### 3.2 Rooms & Messages
- **Room**: Registers matched sessions and duration stats.
- **Message**: Temporarily archives chat messages to support real-time translation and administrative review. Features a TTL index that purges messages after 24 hours to enforce absolute user privacy.

### 3.3 Safety & Moderation Logs
- **Ban**: Stores blacklisted device fingerprints and IP addresses, evaluated during session initiations.
- **Report**: Stores flagged user IDs, reason categories, and chat logs snippets.
- **ModerationLog**: Records administrative audit histories (bans, resolutions).
