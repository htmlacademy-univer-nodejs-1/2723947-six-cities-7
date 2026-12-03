import {IsEmail, IsString, Length, Matches} from 'class-validator';

export const GUEST_EMAIL_DOMAIN = 'guest.invalid';

export class LoginDto {
  @IsEmail()
  @Matches(/^(?!.*@guest\.invalid$).+$/i, {message: 'Гостевой домен зарезервирован'})
  public email!: string;

  @IsString()
  @Length(6, 12)
  public password!: string;
}
