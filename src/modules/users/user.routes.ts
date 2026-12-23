import { Router } from 'express';
import { validateBody } from '../../shared/middlewares/validateBody';
import { validateObjectId } from '../../shared/middlewares/validateObjectId';
import { asyncHandler } from '../../shared/utils/asyncHandler';
import { UserController } from './user.controller';
import { createUserSchema, updateUserSchema } from './user.schema';

export default (userController: UserController): Router => {
  const router = Router();

  router.get('/', asyncHandler(userController.getAllUsers));
  router.get('/:id', validateObjectId(), asyncHandler(userController.getUserById));
  router.post('/', validateBody(createUserSchema), asyncHandler(userController.createUser));
  router.put(
    '/:id',
    validateObjectId(),
    validateBody(updateUserSchema),
    asyncHandler(userController.updateUser)
  );
  router.delete('/:id', validateObjectId(), asyncHandler(userController.deleteUser));

  return router;
};
