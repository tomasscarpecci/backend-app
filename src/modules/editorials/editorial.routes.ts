import { Router } from 'express';
import { EditorialController } from './editorial.controller';

export default (editorialController: EditorialController): Router => {
  const router = Router();

  router.get('/', editorialController.getAll);
  router.get('/:id', editorialController.getById);
  router.post('/', editorialController.create);
  router.put('/:id', editorialController.update);
  router.delete('/:id', editorialController.delete);

  return router;
};
