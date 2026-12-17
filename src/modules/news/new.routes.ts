import { Router } from 'express';
import { NewController } from './new.controller';

export default (newController: NewController): Router => {
  const router = Router();

  router.get('/', newController.getAll);
  router.get('/:id', newController.getById);
  router.post('/', newController.create);
  router.put('/:id', newController.update);
  router.delete('/:id', newController.delete);

  return router;
};
