import { Request, Response } from 'express';
import { UserService } from './user.service';

export class UserController {
  constructor(private userService: UserService) {}

  public getAllUsers = async (_req: Request, res: Response): Promise<void> => {
    const users = await this.userService.findAll();
    res.status(200).json({ message: 'Found all users', data: users });
  };

  public getUserById = async (req: Request, res: Response): Promise<void> => {
    const user = await this.userService.findById(req.params.id);
    res.status(200).json({ message: 'User found', data: user });
  };

  public createUser = async (req: Request, res: Response): Promise<void> => {
    const user = await this.userService.create(req.body);
    res.status(201).json({ message: 'User created', data: user });
  };

  public updateUser = async (req: Request, res: Response): Promise<void> => {
    const user = await this.userService.update(req.params.id, req.body);
    res.status(200).json({ message: 'User updated successfully', data: user });
  };

  public deleteUser = async (req: Request, res: Response): Promise<void> => {
    await this.userService.delete(req.params.id);
    res.status(200).json({ message: 'User deleted successfully', data: null });
  };
}
