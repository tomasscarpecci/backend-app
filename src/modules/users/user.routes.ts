import { Router } from 'express';
import { UserController } from './user.controller';

export default (userController: UserController): Router => {
  const router = Router();

  router.get('/', userController.getAllUsers);
  router.get('/:id', userController.getUserById);
  router.post('/', userController.sanitizeUserInput, userController.createUser);
  router.put('/:id', userController.sanitizeUserInput, userController.updateUser);
  router.delete('/:id', userController.deleteUser);

  return router;
};
