import { Router } from 'express';
import { validateBody } from '../../shared/middlewares/validateBody';
import { validateObjectId } from '../../shared/middlewares/validateObjectId';
import { asyncHandler } from '../../shared/utils/asyncHandler';
import { CategoryController } from './category.controller';
import { createCategorySchema, updateCategorySchema } from './category.schema';

export default (categoryController: CategoryController): Router => {
  const router = Router();

  router.get('/', asyncHandler(categoryController.getAll));
  router.get('/:id', validateObjectId(), asyncHandler(categoryController.getById));
  router.post('/', validateBody(createCategorySchema), asyncHandler(categoryController.create));
  router.put(
    '/:id',
    validateObjectId(),
    validateBody(updateCategorySchema),
    asyncHandler(categoryController.update)
  );
  router.delete('/:id', validateObjectId(), asyncHandler(categoryController.delete));

  return router;
};
