import { Request, Response } from 'express';
import { EditorialService } from './editorial.service';

export class EditorialController {
  constructor(private editorialService: EditorialService) {}

  public getAll = async (_req: Request, res: Response): Promise<void> => {
    try {
      const editoriales = await this.editorialService.findAll();
      res.json({ message: 'found all editorials', editoriales });
    } catch (error) {
      console.error(error);
      res.status(500).json({ message: 'Error fetching editorials' });
    }
  };

  public getById = async (req: Request, res: Response): Promise<void> => {
    try {
      const editorial = await this.editorialService.findById(req.params.id);
      if (!editorial) {
        res.status(404).json({ message: 'Editorial not found' });
        return;
      }
      res.status(200).json({ message: 'Found editorial', data: editorial });
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  };

  public create = async (req: Request, res: Response): Promise<void> => {
    try {
      const result = await this.editorialService.create(req.body);
      if (!result.ok) {
        res.status(404).json({ message: result.message });
        return;
      }
      res.status(201).json({ message: 'Editorial created', data: result.data });
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  };

  public update = async (req: Request, res: Response): Promise<void> => {
    try {
      const result = await this.editorialService.update(req.params.id, req.body);
      if (!result.ok) {
        res.status(404).json({ message: result.message });
        return;
      }
      res.status(200).json({ message: 'Editorial updated', data: result.data });
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  };

  public delete = async (req: Request, res: Response): Promise<void> => {
    try {
      const deleted = await this.editorialService.delete(req.params.id);
      if (!deleted) {
        res.status(404).json({ message: 'Editorial not found' });
        return;
      }
      res.status(200).json({ message: 'Editorial deleted successfully' });
    } catch (error: any) {
      console.error(error);
      res.status(500).json({ message: error.message });
    }
  };
}
