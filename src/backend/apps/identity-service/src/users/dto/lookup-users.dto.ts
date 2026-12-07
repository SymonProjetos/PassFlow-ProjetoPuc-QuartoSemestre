import { ArrayMaxSize, IsArray, IsString } from 'class-validator';

export class LookupUsersDto {
  @IsArray()
  @ArrayMaxSize(500)
  @IsString({ each: true })
  ids: string[];
}
