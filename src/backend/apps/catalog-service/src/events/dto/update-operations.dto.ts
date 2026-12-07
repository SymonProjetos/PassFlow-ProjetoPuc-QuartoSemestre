import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, ValidateIf } from 'class-validator';

export class UpdateOperationsDto {
  @ApiPropertyOptional() @ValidateIf((_object, value) => value !== undefined) @IsBoolean() salesEnabled?: boolean;
  @ApiPropertyOptional() @ValidateIf((_object, value) => value !== undefined) @IsBoolean() checkinEnabled?: boolean;
}
