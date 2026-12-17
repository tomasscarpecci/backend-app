import { Request, Response } from 'express';
import { CategoryService } from './category.service';

/*
  En los Controllers se deben utilizar funciones flecha (arrow functions), porque dichas funciones
  se pasan en los routers de la siguiente manera: router.get('/', categoryController.getAll);
  con lo cual el "this" dentro del controller pierde el contexto si la funcion es una funcion convencional de javascript.
*/

export class CategoryController {
  constructor(private categoryService: CategoryService) {}

  public getAll = async (_req: Request, res: Response): Promise<void> => {
    try {
      const categories = await this.categoryService.findAll();
      res.json({ message: 'found all categories', categories });
    } catch (error) {
      console.error(error);
      res.status(500).json({ message: 'Error fetching categories' });
    }
  };

  public getById = async (req: Request, res: Response): Promise<void> => {
    try {
      const newCategory = await this.categoryService.findById(req.params.id);
      if (!newCategory) {
        res.status(404).json({ message: 'Category not found' });
        return;
      }
      res.status(200).json({ message: 'Category found', data: newCategory });
    } catch (error: any) {
      console.error(error);
      res.status(500).json({ message: error.message });
    }
  };

  public create = async (req: Request, res: Response): Promise<void> => {
    try {
      const result = await this.categoryService.create(req.body);
      if (!result.ok) {
        res.status(404).json({ message: result.message });
        return;
      }
      res.status(201).json({ message: 'Category New created', data: result.data });
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  };

  public update = async (req: Request, res: Response): Promise<void> => {
    try {
      const result = await this.categoryService.update(req.params.id, req.body);
      if (!result.ok) {
        res.status(404).json({ message: result.message });
        return;
      }
      res.status(200).json({ message: 'Category updated successfully', data: result.data });
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  };

  public delete = async (req: Request, res: Response): Promise<void> => {
    try {
      const deleted = await this.categoryService.delete(req.params.id);
      if (!deleted) {
        res.status(404).json({ message: 'Category New not found' });
        return;
      }
      res.status(200).json({ message: 'Category New deleted successfully' });
    } catch (error: any) {
      console.error(error);
      res.status(500).json({ message: error.message });
    }
  };
}
