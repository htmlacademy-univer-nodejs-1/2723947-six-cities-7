import {RequestHandler} from 'express';
import {StatusCodes} from 'http-status-codes';
import {HttpError} from '../http-error.js';
import {Middleware} from './middleware.interface.js';

export class ValidateObjectId implements Middleware {
  constructor(private readonly parameter: string) {}

  public readonly execute: RequestHandler = (request, _response, next) => {
    if (!/^[a-f0-9]{24}$/i.test(request.params[this.parameter] ?? '')) {
      next(new HttpError(StatusCodes.BAD_REQUEST, `Некорректный идентификатор ${this.parameter}`));
      return;
    }
    next();
  };
}
