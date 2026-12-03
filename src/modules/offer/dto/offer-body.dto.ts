import {Type} from 'class-transformer';
import {
  ArrayMaxSize, ArrayMinSize, ArrayUnique, IsArray, IsBoolean, IsDefined, IsIn, IsInt,
  IsISO8601, IsNumber, IsObject, IsString, IsUrl, Length, Matches, Max, Min, ValidateNested,
} from 'class-validator';
import {AMENITIES, Amenity, CITIES, City, HOUSING_TYPES, HousingType} from '../../../types.js';
import {UpdateOfferDto} from './update-offer.dto.js';

class CoordinatesDto {
  @IsDefined()
  @IsNumber()
  @Min(-90)
  @Max(90)
  public latitude!: number;

  @IsDefined()
  @IsNumber()
  @Min(-180)
  @Max(180)
  public longitude!: number;
}

const imageUrl = {'require_protocol': true, protocols: ['http', 'https'], 'require_tld': false};

export class OfferBodyDto {
  @IsString()
  @Length(10, 100)
  public title!: string;

  @IsString()
  @Length(20, 1024)
  public description!: string;

  @IsISO8601({strict: true, strictSeparator: true})
  @Matches(/T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/)
  public publicationDate!: string;

  @IsIn(CITIES)
  public city!: City;

  @IsUrl(imageUrl)
  public previewImage!: string;

  @IsArray()
  @ArrayMinSize(6)
  @ArrayMaxSize(6)
  @IsUrl(imageUrl, {each: true})
  public images!: string[];

  @IsBoolean()
  public isPremium!: boolean;

  @IsIn(HOUSING_TYPES)
  public housingType!: HousingType;

  @IsInt()
  @Min(1)
  @Max(8)
  public bedrooms!: number;

  @IsInt()
  @Min(1)
  @Max(10)
  public maxAdults!: number;

  @IsInt()
  @Min(100)
  @Max(100000)
  public price!: number;

  @IsArray()
  @ArrayMinSize(1)
  @ArrayUnique()
  @IsIn(AMENITIES, {each: true})
  public amenities!: Amenity[];

  @IsObject()
  @ValidateNested()
  @Type(() => CoordinatesDto)
  public coordinates!: CoordinatesDto;
}

export function toOfferUpdate({publicationDate, ...fields}: Partial<OfferBodyDto>): UpdateOfferDto {
  return publicationDate === undefined ? fields : {...fields, publicationDate: new Date(publicationDate)};
}
