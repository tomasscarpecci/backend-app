import { Request, Response } from 'express';
import { CategoryService } from './category.service';

export class CategoryController {
  constructor(private categoryService: CategoryService) {}

  public getAll = async (_req: Request, res: Response): Promise<void> => {
    const categories = await this.categoryService.findAll();
    res.status(200).json({ message: 'Found all categories', data: categories });
  };

  public getById = async (req: Request, res: Response): Promise<void> => {
    const category = await this.categoryService.findById(req.params.id);
    res.status(200).json({ message: 'Category found', data: category });
  };

  public create = async (req: Request, res: Response): Promise<void> => {
    const category = await this.categoryService.create(req.body);
    res.status(201).json({ message: 'Category created', data: category });
  };

  public update = async (req: Request, res: Response): Promise<void> => {
    const category = await this.categoryService.update(req.params.id, req.body);
    res.status(200).json({ message: 'Category updated successfully', data: category });
  };

  public delete = async (req: Request, res: Response): Promise<void> => {
    await this.categoryService.delete(req.params.id);
    res.status(200).json({ message: 'Category deleted successfully', data: null });
  };
}
