# AnonConnect API & WebSockets Documentation

This document describes the REST APIs and WebSockets interface for the AnonConnect stranger chat platform.

---

## 1. REST API Endpoints

### 1.1 Session Initialization

#### **POST** `/api/session/init`
Generates a temporary anonymous profile or connects to an existing session based on the client's device fingerprint.
- **Rate Limit**: Max 20 requests per hour.
- **Request Body**:
  ```json
  {
    "fingerprint": "fp_abcdef123456",
    "interests": ["gaming", "chess"],
    "language": "en",
    "country": "us",
    "timezone": "America/New_York"
  }
  ```
- **Response (200 OK / 201 Created)**:
  ```json
  {
    "token": "JWT_BEARER_TOKEN",
    "user": {
      "id": "6480f2...",
      "anonymousId": "stranger_a9f1b2c3",
      "username": "Stranger",
      "role": "user",
      "interests": ["gaming", "chess"],
      "language": "en",
      "country": "us",
      "trustScore": 100
    }
  }
  ```

---

### 1.2 User Moderation & Safety

#### **POST** `/api/reports`
Submits a report against the active room partner, captures recent chat logs as evidence, and deducts points from the reported user's reputation score.
- **Headers**: `Authorization: Bearer <token>`
- **Request Body**:
  ```json
  {
    "reportedId": "6480f2...",
    "roomId": "room_e32b40...",
    "reason": "inappropriate",
    "details": "User exhibited offensive behavior"
  }
  ```
- **Response (201 Created)**:
  ```json
  {
    "message": "Report submitted successfully.",
    "reportId": "6482c3..."
  }
  ```

#### **POST** `/api/blocks`
Blocks a specific user manually, preventing future matchmaking connections between the two users.
- **Headers**: `Authorization: Bearer <token>`
- **Request Body**:
  ```json
  {
    "blockedId": "6480f2..."
  }
  ```
- **Response (201 Created)**:
  ```json
  {
    "message": "User blocked successfully. You will not be matched again."
  }
  ```

---
---

## 2. Socket.IO Events

All WebSocket connections must append the token in handshakes (`socket.handshake.auth.token` or `socket.handshake.headers.authorization`).

| Event Name | Direction | Payload | Description |
|---|---|---|---|
| **`join_queue`** | Client -> Server | `{ type: 'text' \| 'video' }` | Enters the matchmaking queue. |
| **`leave_queue`** | Client -> Server | `void` | Exits the matchmaking queue. |
| **`waiting_in_queue`**| Server -> Client | `void` | Fired when no instant match is available. |
| **`match_found`** | Server -> Client | `{ roomId: string, partner: StrangerProfile }` | Fired when a match is successfully paired. |
| **`message`** | Bi-directional | `{ roomId: string, text: string, translateTo?: string }` | Sends/receives messages. |
| **`typing`** | Bi-directional | `{ roomId: string }` | Dispatches indicator typing states. |
| **`stop_typing`** | Bi-directional | `{ roomId: string }` | Dispatches stop-typing states. |
| **`next_stranger`** | Client -> Server | `{ roomId: string }` | Terminates match and triggers immediate re-queue. |
| **`partner_disconnected`** | Server -> Client| `{ reason: 'skipped' \| 'disconnected' }` | Fired when matching partner skips or disconnects. |
| **`video_offer`** / **`video_answer`** / **`ice_candidate`** | Bi-directional | WebRTC SDP/ICE payloads | Passes WebRTC signaling frames between peers. |
| **`screen_share_start`** / **`screen_share_stop`** | Bi-directional | `{ roomId: string }` | Toggles screen sharing indicator flags. |
