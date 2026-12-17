import { NextFunction, Request, Response } from 'express';
import { UserService } from './user.service';

/*
  En los Controllers se deben utilizar funciones flecha (arrow functions), porque dichas funciones
  se pasan en los routers de la siguiente manera: router.get('/', userController.getAllUsers);
  con lo cual el "this" dentro del controller pierde el contexto si la funcion es una funcion convencional de javascript.
*/

export class UserController {
  constructor(private userService: UserService) {}

  public sanitizeUserInput = (req: Request, _res: Response, next: NextFunction): void => {
    req.body = req.body ?? {};
    req.body.sanitizedInput = {
      Nombre: req.body.Nombre,
      Apellido: req.body.Apellido,
      Mail: req.body.Mail,
      Clave: req.body.Clave,
      newscategories: req.body.newscategories,
    };
    Object.keys(req.body.sanitizedInput).forEach((key) => {
      if (req.body.sanitizedInput[key] === undefined) {
        delete req.body.sanitizedInput[key];
      }
    });
    next();
  };

  public getAllUsers = async (_req: Request, res: Response): Promise<void> => {
    try {
      const users = await this.userService.findAll();
      res.status(200).json({ message: 'found all users', data: users });
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  };

  public getUserById = async (req: Request, res: Response): Promise<void> => {
    try {
      const user = await this.userService.findById(req.params.id);
      res.status(200).json({ message: 'found user', data: user });
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  };

  public createUser = async (req: Request, res: Response): Promise<void> => {
    try {
      console.log('Request Body:', req.body);
      const result = await this.userService.create(req.body.sanitizedInput);
      if (!result.ok) {
        res.status(404).json({ message: result.message });
        return;
      }
      res.status(201).json({ message: 'User created', data: result.data });
    } catch (error: any) {
      console.error(error);
      res.status(500).json({ message: error.message });
    }
  };

  public updateUser = async (_req: Request, res: Response): Promise<void> => {
    res.status(500).json({ message: 'Not implemented' });
  };

  public deleteUser = async (req: Request, res: Response): Promise<void> => {
    try {
      const deleted = await this.userService.delete(req.params.id);
      if (!deleted) {
        res.status(404).json({ message: 'User not found' });
        return;
      }
      res.status(200).json({ message: 'User deleted successfully' });
    } catch (error: any) {
      console.error(error);
      res.status(500).json({ message: error.message });
    }
  };
}
