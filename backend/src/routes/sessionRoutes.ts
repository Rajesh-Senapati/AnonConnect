import { Router } from 'express';
import { initSession } from '../controllers/sessionController.js';
import { sessionLimiter } from '../middleware/rateLimiter.js';

const router = Router();

router.post('/init', sessionLimiter, initSession);

export default router;
