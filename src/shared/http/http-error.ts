export type ErrorDetail = {field: string; message: string};

export class HttpError extends Error {
  constructor(public readonly status: number, message: string, public readonly details?: ErrorDetail[]) {
    super(message);
    this.name = 'HttpError';
  }
}
