import express from 'express';
import { authorize, requireAuth } from '../middleware/auth';

const router = express.Router();

router.use(requireAuth, authorize('handleUsers'));
