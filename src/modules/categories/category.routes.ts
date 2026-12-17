import { Router } from 'express';
import { CategoryController } from './category.controller';

export default (categoryController: CategoryController): Router => {
  const router = Router();

  router.get('/', categoryController.getAll);
  router.get('/:id', categoryController.getById);
  router.post('/', categoryController.create);
  router.put('/:id', categoryController.update);
  router.delete('/:id', categoryController.delete);

  return router;
};
