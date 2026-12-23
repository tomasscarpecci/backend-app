import { Request, Response } from 'express';
import { ReadingListService } from './readingList.service';

export class ReadingListController {
  constructor(private readingListService: ReadingListService) {}

  public getAll = async (_req: Request, res: Response): Promise<void> => {
    const lists = await this.readingListService.findAll();
    res.status(200).json({ message: 'Found all reading lists', data: lists });
  };

  public getById = async (req: Request, res: Response): Promise<void> => {
    const list = await this.readingListService.findById(req.params.id);
    res.status(200).json({ message: 'Reading list found', data: list });
  };

  public create = async (req: Request, res: Response): Promise<void> => {
    const list = await this.readingListService.create(req.body);
    res.status(201).json({ message: 'Reading list created', data: list });
  };

  public update = async (req: Request, res: Response): Promise<void> => {
    const list = await this.readingListService.update(req.params.id, req.body);
    res.status(200).json({ message: 'Reading list updated successfully', data: list });
  };

  public delete = async (req: Request, res: Response): Promise<void> => {
    await this.readingListService.delete(req.params.id);
    res.status(200).json({ message: 'Reading list deleted successfully', data: null });
  };
}
