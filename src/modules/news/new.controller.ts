import { Request, Response } from 'express';
import { NewsQueryInput, RelatedNewsQueryInput } from './new.schema';
import { NewService } from './new.service';

export class NewController {
  constructor(private newService: NewService) {}

  public getAll = async (req: Request, res: Response): Promise<void> => {
    const filters = req.query as unknown as NewsQueryInput;
    const news = await this.newService.findAll(filters);
    res.status(200).json({ message: 'Found all news', data: news });
  };

  public getRelated = async (req: Request, res: Response): Promise<void> => {
    const { limit } = req.query as unknown as RelatedNewsQueryInput;
    const related = await this.newService.findRelated(req.params.id, limit);
    res.status(200).json({ message: 'Related news found', data: related });
  };

  public getById = async (req: Request, res: Response): Promise<void> => {
    const noti = await this.newService.findById(req.params.id);
    res.status(200).json({ message: 'News found', data: noti });
  };

  public create = async (req: Request, res: Response): Promise<void> => {
    const noti = await this.newService.create(req.body);
    res.status(201).json({ message: 'News created', data: noti });
  };

  public update = async (req: Request, res: Response): Promise<void> => {
    const noti = await this.newService.update(req.params.id, req.body);
    res.status(200).json({ message: 'News updated', data: noti });
  };

  public delete = async (req: Request, res: Response): Promise<void> => {
    await this.newService.delete(req.params.id);
    res.status(200).json({ message: 'News deleted successfully', data: null });
  };
}
