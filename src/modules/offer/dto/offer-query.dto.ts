import {Transform} from 'class-transformer';
import {IsIn, IsInt, Max, Min, ValidateIf} from 'class-validator';
import {CITIES, City} from '../../../types.js';

export class OfferListQuery {
  @ValidateIf((_query, value) => value !== undefined)
  @Transform(({value}) => typeof value === 'string' && /^\d+$/.test(value) ? Number(value) : value)
  @IsInt()
  @Min(1)
  @Max(Number.MAX_SAFE_INTEGER)
  public limit?: number;
}

export class PremiumOfferQuery {
  @IsIn(CITIES)
  public city!: City;
}
