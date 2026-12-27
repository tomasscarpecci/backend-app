import { Router } from 'express';
import { validateBody } from '../../shared/middlewares/validateBody';
import { validateObjectId } from '../../shared/middlewares/validateObjectId';
import { validateQuery } from '../../shared/middlewares/validateQuery';
import { asyncHandler } from '../../shared/utils/asyncHandler';
import { EditorialController } from './editorial.controller';
import {
  createEditorialSchema,
  editorialQuerySchema,
  updateEditorialSchema,
} from './editorial.schema';

export default (editorialController: EditorialController): Router => {
  const router = Router();

  router.get('/', validateQuery(editorialQuerySchema), asyncHandler(editorialController.getAll));
  router.get('/:id', validateObjectId(), asyncHandler(editorialController.getById));
  router.post('/', validateBody(createEditorialSchema), asyncHandler(editorialController.create));
  router.put(
    '/:id',
    validateObjectId(),
    validateBody(updateEditorialSchema),
    asyncHandler(editorialController.update)
  );
  router.delete('/:id', validateObjectId(), asyncHandler(editorialController.delete));

  return router;
};
