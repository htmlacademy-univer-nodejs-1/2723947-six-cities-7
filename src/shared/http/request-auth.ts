import {createHash, randomBytes} from 'node:crypto';
import {Request, Response} from 'express';
import {StatusCodes} from 'http-status-codes';
import {inject, injectable} from 'inversify';
import {AuthService} from '../../modules/session/auth-service.interface.js';
import {GUEST_EMAIL_DOMAIN} from '../../modules/session/dto/login.dto.js';
import {UserDocument} from '../../modules/user/user.model.js';
import {UserService} from '../../modules/user/user-service.interface.js';
import {Component} from '../di/component.js';
import {HttpError} from './http-error.js';

@injectable()
export class RequestAuth {
  constructor(
    @inject(Component.AuthService) private readonly auth: AuthService,
    @inject(Component.UserService) private readonly users: UserService,
  ) {}

  public token(request: Request): string {
    const token = /^Bearer ([^\s,]+)$/i.exec(request.get('Authorization') ?? '')?.[1];
    if (!token) {
      throw new HttpError(StatusCodes.UNAUTHORIZED, 'Требуется действующий Bearer-токен');
    }
    return token;
  }

  public async requireUser(request: Request): Promise<UserDocument> {
    return this.auth.check(this.token(request));
  }

  public async optionalUser(request: Request): Promise<UserDocument | undefined> {
    if (request.get('Authorization') !== undefined) {
      return this.requireUser(request);
    }
    const cookie = /(?:^|;\s*)six_cities_guest=([a-f0-9]{64})(?=;|$)/.exec(request.get('Cookie') ?? '')?.[1];
    return cookie ? (await this.users.findByEmail(this.guestEmail(cookie))) ?? undefined : undefined;
  }

  public async actor(request: Request, response: Response): Promise<UserDocument> {
    const user = await this.optionalUser(request);
    if (user) {
      return user;
    }
    const token = randomBytes(32).toString('hex');
    const guest = await this.users.create({
      name: 'Гость',
      email: this.guestEmail(token),
      password: randomBytes(32).toString('hex'),
      type: 'regular',
    });
    response.cookie('six_cities_guest', token, {httpOnly: true, sameSite: 'lax', secure: request.secure});
    return guest;
  }

  private guestEmail(token: string): string {
    return `${createHash('sha256').update(token).digest('hex')}@${GUEST_EMAIL_DOMAIN}`;
  }
}
