import {Request, Response} from 'express';
import {inject, injectable} from 'inversify';
import {Component} from '../../shared/di/component.js';
import {Controller} from '../../shared/http/controller.js';
import {ValidateDto} from '../../shared/http/middleware/validate-dto.js';
import {ValidateObjectId} from '../../shared/http/middleware/validate-object-id.js';
import {RequestAuth} from '../../shared/http/request-auth.js';
import {CommentService} from './comment-service.interface.js';
import {toCommentResponse} from './comment.response.js';
import {CreateCommentBodyDto} from './dto/create-comment.dto.js';

@injectable()
export class CommentController extends Controller {
  constructor(
    @inject(Component.CommentService) private readonly comments: CommentService,
    @inject(Component.RequestAuth) private readonly auth: RequestAuth,
  ) {
    super('/offers');
    const offerId = new ValidateObjectId('offerId');
    this.addRoute({path: '/:offerId/comments', method: 'get', middleware: [offerId], handler: this.index});
    this.addRoute({path: '/:offerId/comments', method: 'post', middleware: [offerId, new ValidateDto(CreateCommentBodyDto)], handler: this.create});
  }

  private async index(request: Request, response: Response): Promise<void> {
    await this.auth.optionalUser(request);
    const comments = await this.comments.findByOfferId(request.params.offerId);
    this.ok(response, comments.map((comment) => toCommentResponse(comment, request)));
  }

  private async create(request: Request, response: Response): Promise<void> {
    const user = await this.auth.actor(request, response);
    const {text, rating} = request.body as CreateCommentBodyDto;
    const comment = await this.comments.create({text, rating, offerId: request.params.offerId, authorId: user.id});
    this.created(response, toCommentResponse(comment, request));
  }
}
