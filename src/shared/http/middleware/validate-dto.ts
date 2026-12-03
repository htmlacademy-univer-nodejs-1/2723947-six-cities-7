import {ClassConstructor, plainToInstance} from 'class-transformer';
import {validateSync, ValidationError} from 'class-validator';
import {RequestHandler} from 'express';
import {StatusCodes} from 'http-status-codes';
import {ErrorDetail, HttpError} from '../http-error.js';
import {Middleware} from './middleware.interface.js';

function getDetails(errors: ValidationError[], prefix = ''): ErrorDetail[] {
  return errors.flatMap(({property, constraints, children}) => {
    const field = prefix + property;
    return [
      ...Object.values(constraints ?? {}).map((message) => ({field, message})),
      ...getDetails(children ?? [], `${field}.`),
    ];
  });
}

export class ValidateDto implements Middleware {
  constructor(
    private readonly dto: ClassConstructor<object>,
    private readonly source: 'body' | 'query' = 'body',
    private readonly partial = false,
  ) {}

  public readonly execute: RequestHandler = (request, _response, next) => {
    const input: unknown = request[this.source];
    if (typeof input !== 'object' || input === null || Array.isArray(input) ||
      (this.partial && Object.keys(input).length === 0)) {
      next(new HttpError(StatusCodes.BAD_REQUEST, 'Ожидается объект с данными'));
      return;
    }
    const dto = plainToInstance(this.dto, input);
    const errors = validateSync(dto, {
      whitelist: true,
      forbidNonWhitelisted: true,
      forbidUnknownValues: true,
      skipUndefinedProperties: this.partial,
      validationError: {target: false, value: false},
    });
    if (errors.length) {
      next(new HttpError(StatusCodes.BAD_REQUEST, 'Некорректные данные запроса', getDetails(errors)));
      return;
    }
    request[this.source] = dto;
    next();
  };
}
