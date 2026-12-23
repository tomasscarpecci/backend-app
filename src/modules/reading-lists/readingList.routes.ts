import { Router } from 'express';
import { validateBody } from '../../shared/middlewares/validateBody';
import { validateObjectId } from '../../shared/middlewares/validateObjectId';
import { asyncHandler } from '../../shared/utils/asyncHandler';
import { ReadingListController } from './readingList.controller';
import { createReadingListSchema, updateReadingListSchema } from './readingList.schema';

export default (readingListController: ReadingListController): Router => {
  const router = Router();
  router.get('/', asyncHandler(readingListController.getAll));
  router.get('/:id', validateObjectId(), asyncHandler(readingListController.getById));
  router.post('/', validateBody(createReadingListSchema), asyncHandler(readingListController.create));
  router.put(
    '/:id',
    validateObjectId(),
    validateBody(updateReadingListSchema),
    asyncHandler(readingListController.update)
  );
  router.delete('/:id', validateObjectId(), asyncHandler(readingListController.delete));
  return router;
};
