import { Router } from 'express';
import { listActivities, getActivity, createActivity, updateActivity, deleteActivity } from '../controllers/activity.controller';
import { authenticate, isManagerOrAbove, optionalAuth } from '../middleware/auth.middleware';
import { validate } from '../middleware/validate.middleware';
import { createActivitySchema } from '../dto/schemas';

const router = Router();

router.get ('/',           optionalAuth, listActivities);
router.get ('/:idOrSlug',  optionalAuth, getActivity);
router.post('/',           authenticate, isManagerOrAbove, validate(createActivitySchema), createActivity);
router.put ('/:id',        authenticate, isManagerOrAbove, updateActivity);
router.delete('/:id',      authenticate, isManagerOrAbove, deleteActivity);

export default router;
