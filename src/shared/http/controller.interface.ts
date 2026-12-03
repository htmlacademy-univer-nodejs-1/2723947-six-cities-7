import {Request, Response, Router} from 'express';
import {Middleware} from './middleware/middleware.interface.js';

export interface Route {
  path: string;
  method: 'get' | 'post' | 'patch' | 'put' | 'delete';
  handler: (request: Request, response: Response) => Promise<void>;
  middleware?: Middleware[];
}

export interface ControllerInterface {
  basePath: string;
  router: Router;
}
