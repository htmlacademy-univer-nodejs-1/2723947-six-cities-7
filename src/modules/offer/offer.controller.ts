import {Request, Response} from 'express';
import {StatusCodes} from 'http-status-codes';
import {inject, injectable} from 'inversify';
import {Component} from '../../shared/di/component.js';
import {Controller} from '../../shared/http/controller.js';
import {HttpError} from '../../shared/http/http-error.js';
import {ValidateDto} from '../../shared/http/middleware/validate-dto.js';
import {ValidateObjectId} from '../../shared/http/middleware/validate-object-id.js';
import {RequestAuth} from '../../shared/http/request-auth.js';
import {OfferBodyDto, toOfferUpdate} from './dto/offer-body.dto.js';
import {OfferListQuery, PremiumOfferQuery} from './dto/offer-query.dto.js';
import {OfferService} from './offer-service.interface.js';
import {toOfferResponse, toOfferSummaries} from './offer.response.js';

@injectable()
export class OfferController extends Controller {
  constructor(
    @inject(Component.OfferService) private readonly offers: OfferService,
    @inject(Component.RequestAuth) private readonly auth: RequestAuth,
  ) {
    super('/offers');
    const offerId = new ValidateObjectId('offerId');
    this.addRoute({path: '/', method: 'get', middleware: [new ValidateDto(OfferListQuery, 'query')], handler: this.index});
    this.addRoute({path: '/', method: 'post', middleware: [new ValidateDto(OfferBodyDto)], handler: this.create});
    this.addRoute({path: '/premium', method: 'get', middleware: [new ValidateDto(PremiumOfferQuery, 'query')], handler: this.premium});
    this.addRoute({path: '/:offerId', method: 'get', middleware: [offerId], handler: this.show});
    this.addRoute({path: '/:offerId', method: 'patch', middleware: [offerId, new ValidateDto(OfferBodyDto, 'body', true)], handler: this.update});
    this.addRoute({path: '/:offerId', method: 'delete', middleware: [offerId], handler: this.delete});
  }

  private async index(request: Request, response: Response): Promise<void> {
    const user = await this.auth.optionalUser(request);
    const {limit} = request.query as OfferListQuery;
    this.ok(response, toOfferSummaries(await this.offers.find(limit, user?.id)));
  }

  private async premium(request: Request, response: Response): Promise<void> {
    const user = await this.auth.optionalUser(request);
    const {city} = request.query as unknown as PremiumOfferQuery;
    this.ok(response, toOfferSummaries(await this.offers.findPremium(city, user?.id)));
  }

  private async show(request: Request, response: Response): Promise<void> {
    const user = await this.auth.optionalUser(request);
    const offer = await this.offers.findById(request.params.offerId, user?.id);
    if (!offer) {
      throw new HttpError(StatusCodes.NOT_FOUND, 'Предложение не найдено');
    }
    this.ok(response, toOfferResponse(offer, request));
  }

  private async create(request: Request, response: Response): Promise<void> {
    const user = await this.auth.actor(request, response);
    const {publicationDate, ...body} = request.body as OfferBodyDto;
    const offer = await this.offers.create({...body, publicationDate: new Date(publicationDate), authorId: user.id});
    this.created(response, toOfferResponse(offer, request));
  }

  private async update(request: Request, response: Response): Promise<void> {
    const user = await this.auth.optionalUser(request);
    const dto = toOfferUpdate(request.body as Partial<OfferBodyDto>);
    const offer = await this.offers.updateById(request.params.offerId, dto, undefined, user?.id);
    if (!offer) {
      throw new HttpError(StatusCodes.NOT_FOUND, 'Предложение не найдено');
    }
    this.ok(response, toOfferResponse(offer, request));
  }

  private async delete(request: Request, response: Response): Promise<void> {
    await this.auth.optionalUser(request);
    if (!await this.offers.deleteById(request.params.offerId)) {
      throw new HttpError(StatusCodes.NOT_FOUND, 'Предложение не найдено');
    }
    this.noContent(response);
  }
}
