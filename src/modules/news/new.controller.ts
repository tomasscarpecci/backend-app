import { Request, Response } from 'express';
import { ObjectId } from '@mikro-orm/mongodb';
import { NewService } from './new.service';

export class NewController {
  constructor(private newService: NewService) {}

  public getAll = async (_req: Request, res: Response): Promise<void> => {
    try {
      const news = await this.newService.findAll();
      res.json({ message: 'found all news', news });
    } catch (error) {
      console.error(error);
      res.status(500).json({ message: 'Error fetching news' });
    }
  };

  public getById = async (req: Request, res: Response): Promise<void> => {
    try {
      const { id } = req.params;
      if (!ObjectId.isValid(id)) {
        res.status(400).json({ message: 'Invalid ID format' });
        return;
      }
      const noti = await this.newService.findById(id);
      if (!noti) {
        res.status(404).json({ message: 'New not found' });
        return;
      }
      res.status(200).json({ message: 'Found New', data: noti });
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  };

  public create = async (req: Request, res: Response): Promise<void> => {
    try {
      const result = await this.newService.create(req.body);
      if (!result.ok) {
        res.status(404).json({ message: result.message });
        return;
      }
      res.status(201).json({ message: 'New created', data: result.data });
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  };

  public update = async (req: Request, res: Response): Promise<void> => {
    try {
      const id = req.params.id;
      if (!ObjectId.isValid(id)) {
        res.status(400).json({ message: 'Invalid ID format' });
        return;
      }
      const result = await this.newService.update(id, req.body);
      if (!result.ok) {
        res.status(404).json({ message: result.message });
        return;
      }
      res.status(200).json({ message: 'New updated', data: result.data });
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  };

  public delete = async (req: Request, res: Response): Promise<void> => {
    try {
      const id = req.params.id;
      if (!ObjectId.isValid(id)) {
        res.status(400).json({ message: 'Invalid ID format' });
        return;
      }
      const deleted = await this.newService.delete(id);
      if (!deleted) {
        res.status(404).json({ message: 'New not found' });
        return;
      }
      res.status(200).json({ message: 'New deleted successfully' });
    } catch (error: any) {
      console.error(error);
      res.status(500).json({ message: error.message });
    }
  };
}
