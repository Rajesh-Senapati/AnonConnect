import { Router } from 'express';
import { createReport, createBlock } from '../controllers/moderationController.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();

// Secure all moderation API calls with authentication
router.use(authenticate);

router.post('/reports', createReport);
router.post('/blocks', createBlock);

export default router;
