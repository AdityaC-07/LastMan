import { Router } from 'express';
import * as controller from '../controllers/matchController.js';
import { authenticate } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { createMatchSchema, listMatchesSchema, updateMatchSchema } from '../validators/matches.js';
import { matchIdSchema } from '../validators/matches.js';

const router = Router();
router.get('/', validateQuery, controller.list);
router.post('/', authenticate, validate(createMatchSchema), controller.create);
router.get('/:id', validateId, controller.get);
router.patch('/:id', authenticate, validateId, validate(updateMatchSchema), controller.update);
router.delete('/:id', authenticate, validateId, controller.cancel);
router.post('/:id/join', authenticate, validateId, controller.join);
router.post('/:id/leave', authenticate, validateId, controller.leave);

function validateId(req, _res, next) {
  const result = matchIdSchema.safeParse(req.params.id);
  if (!result.success) return next(Object.assign(new Error('Invalid match id'), { status: 400 }));
  next();
}

function validateQuery(req, _res, next) {
  const result = listMatchesSchema.safeParse(Object.fromEntries(Object.entries(req.query).map(([key, value]) => [key, Array.isArray(value) ? value[0] : value])));
  if (!result.success) return next(Object.assign(new Error('Query validation failed'), { status: 400, details: result.error.issues }));
  req.validatedQuery = result.data;
  next();
}
export default router;
