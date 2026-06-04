import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import helmet from 'helmet';
import dotenv from 'dotenv';
import { connectDB } from './config/db.js';
import { errorHandler } from './middleware/errorHandler.js';
import { apiLimiter } from './middleware/rateLimiter.js';
import sessionRoutes from './routes/sessionRoutes.js';
import moderationRoutes from './routes/moderationRoutes.js';
import { setupChatSocket } from './sockets/chatSocket.js';

dotenv.config();

const app = express();
const httpServer = createServer(app);

// Configure Socket.IO
const io = new Server(httpServer, {
  cors: {
    origin: process.env.FRONTEND_URL || 'http://localhost:3000',
    methods: ['GET', 'POST'],
    credentials: true,
  },
});

// Middlewares
app.use(helmet());
app.use(
  cors({
    origin: process.env.FRONTEND_URL || 'http://localhost:3000',
    credentials: true,
  })
);
app.use(express.json());

// Apply global rate limiter to REST APIs
app.use('/api', apiLimiter);

// Database Connection
connectDB();

// API Routes
app.use('/api/session', sessionRoutes);
app.use('/api', moderationRoutes);

// Base Route
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'OK', message: 'AnonConnect Server is running smoothly' });
});

// Setup Socket.IO Event router
setupChatSocket(io);

// Global Error Handler
app.use(errorHandler);

const PORT = process.env.PORT || 5000;
httpServer.listen(PORT, () => {
  console.log(`AnonConnect Backend running on port ${PORT}`);
});
