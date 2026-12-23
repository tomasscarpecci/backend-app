import { Router } from 'express';
import { validateBody } from '../../shared/middlewares/validateBody';
import { validateObjectId } from '../../shared/middlewares/validateObjectId';
import { asyncHandler } from '../../shared/utils/asyncHandler';
import { TagController } from './tag.controller';
import { createTagSchema, updateTagSchema } from './tag.schema';

export default (tagController: TagController): Router => {
  const router = Router();

  router.get('/', asyncHandler(tagController.getAll));
  router.get('/:id', validateObjectId(), asyncHandler(tagController.getById));
  router.post('/', validateBody(createTagSchema), asyncHandler(tagController.create));
  router.put(
    '/:id',
    validateObjectId(),
    validateBody(updateTagSchema),
    asyncHandler(tagController.update)
  );
  router.delete('/:id', validateObjectId(), asyncHandler(tagController.delete));

  return router;
};
