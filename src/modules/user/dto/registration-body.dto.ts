import {IsIn, IsString, Length} from 'class-validator';
import {UserType} from '../../../types.js';
import {LoginDto} from '../../session/dto/login.dto.js';

export class RegistrationBodyDto extends LoginDto {
  @IsString()
  @Length(1, 15)
  public name!: string;

  @IsIn(['regular', 'pro'])
  public type!: UserType;
}
