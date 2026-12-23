import { Request, Response } from 'express';
import { TagService } from './tag.service';

export class TagController {
  constructor(private tagService: TagService) {}

  public getAll = async (_req: Request, res: Response): Promise<void> => {
    const tags = await this.tagService.findAll();
    res.status(200).json({ message: 'Found all tags', data: tags });
  };

  public getById = async (req: Request, res: Response): Promise<void> => {
    const tag = await this.tagService.findById(req.params.id);
    res.status(200).json({ message: 'Tag found', data: tag });
  };

  public create = async (req: Request, res: Response): Promise<void> => {
    const tag = await this.tagService.create(req.body);
    res.status(201).json({ message: 'Tag created', data: tag });
  };

  public update = async (req: Request, res: Response): Promise<void> => {
    const tag = await this.tagService.update(req.params.id, req.body);
    res.status(200).json({ message: 'Tag updated successfully', data: tag });
  };

  public delete = async (req: Request, res: Response): Promise<void> => {
    await this.tagService.delete(req.params.id);
    res.status(200).json({ message: 'Tag deleted successfully', data: null });
  };
}