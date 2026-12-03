import {randomUUID} from 'node:crypto';
import {mkdir, unlink, writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {Request, Response} from 'express';
import {StatusCodes} from 'http-status-codes';
import {inject, injectable} from 'inversify';
import multer from 'multer';
import {Component} from '../../shared/di/component.js';
import {Controller} from '../../shared/http/controller.js';
import {HttpError} from '../../shared/http/http-error.js';
import {ValidateDto} from '../../shared/http/middleware/validate-dto.js';
import {Middleware} from '../../shared/http/middleware/middleware.interface.js';
import {RequestAuth} from '../../shared/http/request-auth.js';
import {AuthService} from '../session/auth-service.interface.js';
import {LoginDto} from '../session/dto/login.dto.js';
import {CreateUserDto} from './dto/create-user.dto.js';
import {RegistrationBodyDto} from './dto/registration-body.dto.js';
import {UserService} from './user-service.interface.js';
import {toUserResponse, UserResponse} from './user.response.js';

export const AVATAR_DIRECTORY = 'uploads/avatars';

type SessionResponse = {token: string; user: UserResponse};

const upload = multer({
  limits: {fileSize: 5 * 1024 * 1024, files: 1, fields: 4},
  fileFilter: (_request, file, callback) => {
    if (file.mimetype === 'image/jpeg' || file.mimetype === 'image/png') {
      callback(null, true);
      return;
    }
    callback(new HttpError(StatusCodes.UNSUPPORTED_MEDIA_TYPE, 'Для аватара разрешены JPG и PNG'));
  },
}).single('avatar');

const pngSignature = Buffer.from('89504e470d0a1a0a', 'hex');
const jpegSignature = Buffer.from('ffd8ff', 'hex');
const avatarUpload: Middleware = {
  execute(request, response, next) {
    if (!request.is('multipart/form-data')) {
      next(new HttpError(StatusCodes.UNSUPPORTED_MEDIA_TYPE, 'Ожидается multipart/form-data'));
      return;
    }
    upload(request, response, (error?: unknown) => {
      if (error) {
        next(error);
        return;
      }
      const file = request.file;
      if (file) {
        const signature = file.mimetype === 'image/png' ? pngSignature : jpegSignature;
        if (!file.buffer.subarray(0, signature.length).equals(signature)) {
          next(new HttpError(StatusCodes.UNSUPPORTED_MEDIA_TYPE, 'Ожидается изображение JPG или PNG'));
          return;
        }
      }
      next();
    });
  },
};

@injectable()
export class UserController extends Controller {
  constructor(
    @inject(Component.UserService) private readonly users: UserService,
    @inject(Component.AuthService) private readonly auth: AuthService,
    @inject(Component.RequestAuth) private readonly requestAuth: RequestAuth,
  ) {
    super('/users');
    this.addRoute({path: '/', method: 'post', middleware: [avatarUpload, new ValidateDto(RegistrationBodyDto)], handler: this.create});
    this.addRoute({path: '/login', method: 'post', middleware: [new ValidateDto(LoginDto)], handler: this.login});
    this.addRoute({path: '/login', method: 'get', handler: this.check});
    this.addRoute({path: '/login', method: 'delete', handler: this.logout});
  }

  private async create(request: Request, response: Response): Promise<void> {
    const {name, email, type, password} = request.body as RegistrationBodyDto;

    let avatarPath: string | undefined;
    if (request.file) {
      const extension = request.file.mimetype === 'image/png' ? 'png' : 'jpg';
      avatarPath = `${randomUUID()}.${extension}`;
      await mkdir(AVATAR_DIRECTORY, {recursive: true});
      await writeFile(join(AVATAR_DIRECTORY, avatarPath), request.file.buffer, {flag: 'wx'});
    }
    const dto: CreateUserDto = {name, email, type, password, avatarPath};
    const user = await this.users.create(dto).catch(async (error: unknown) => {
      if (avatarPath) {
        await unlink(join(AVATAR_DIRECTORY, avatarPath));
      }
      throw error;
    });
    this.created(response, toUserResponse(user, request));
  }

  private async login(request: Request, response: Response): Promise<void> {
    const {email, password} = request.body as LoginDto;
    const result = await this.auth.login({email, password});
    const body: SessionResponse = {token: result.token, user: toUserResponse(result.user, request)};
    this.ok(response, body);
  }

  private async check(request: Request, response: Response): Promise<void> {
    this.ok(response, toUserResponse(await this.requestAuth.requireUser(request), request));
  }

  private async logout(request: Request, response: Response): Promise<void> {
    if (request.get('Authorization') !== undefined) {
      await this.auth.logout(this.requestAuth.token(request));
    }
    this.noContent(response);
  }
}
