import { Router } from 'express';
import { validateBody } from '../../shared/middlewares/validateBody';
import { validateObjectId } from '../../shared/middlewares/validateObjectId';
import { validateQuery } from '../../shared/middlewares/validateQuery';
import { asyncHandler } from '../../shared/utils/asyncHandler';
import { NewController } from './new.controller';
import {
  createNewSchema,
  newsQuerySchema,
  relatedNewsQuerySchema,
  updateNewSchema,
} from './new.schema';

export default (newController: NewController): Router => {
  const router = Router();

  router.get('/', validateQuery(newsQuerySchema), asyncHandler(newController.getAll));
  router.get(
    '/:id/related',
    validateObjectId(),
    validateQuery(relatedNewsQuerySchema),
    asyncHandler(newController.getRelated)
  );
  router.get('/:id', validateObjectId(), asyncHandler(newController.getById));
  router.post('/', validateBody(createNewSchema), asyncHandler(newController.create));
  router.put(
    '/:id',
    validateObjectId(),
    validateBody(updateNewSchema),
    asyncHandler(newController.update)
  );
  router.delete('/:id', validateObjectId(), asyncHandler(newController.delete));

  return router;
};
