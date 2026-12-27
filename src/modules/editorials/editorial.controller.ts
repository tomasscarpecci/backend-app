import { Request, Response } from 'express';
import { EditorialQueryInput } from './editorial.schema';
import { EditorialService } from './editorial.service';

export class EditorialController {
  constructor(private editorialService: EditorialService) {}

  public getAll = async (req: Request, res: Response): Promise<void> => {
    const filters = req.query as unknown as EditorialQueryInput;
    const editorials = await this.editorialService.findAll(filters);
    res.status(200).json({ message: 'Found all editorials', data: editorials });
  };

  public getById = async (req: Request, res: Response): Promise<void> => {
    const editorial = await this.editorialService.findById(req.params.id);
    res.status(200).json({ message: 'Editorial found', data: editorial });
  };

  public create = async (req: Request, res: Response): Promise<void> => {
    const editorial = await this.editorialService.create(req.body);
    res.status(201).json({ message: 'Editorial created', data: editorial });
  };

  public update = async (req: Request, res: Response): Promise<void> => {
    const editorial = await this.editorialService.update(req.params.id, req.body);
    res.status(200).json({ message: 'Editorial updated', data: editorial });
  };

  public delete = async (req: Request, res: Response): Promise<void> => {
    await this.editorialService.delete(req.params.id);
    res.status(200).json({ message: 'Editorial deleted successfully', data: null });
  };
}
