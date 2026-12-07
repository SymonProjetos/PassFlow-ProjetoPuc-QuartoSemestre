import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsInt,
  IsMongoId,
  IsOptional,
  IsString,
  Max,
  Min,
  ValidateNested,
} from 'class-validator';

export class ReservationItemDto {
  @ApiProperty() @IsMongoId() sectorId: string;

  @ApiPropertyOptional({ description: 'Código do assento — só em eventos com lugar marcado' })
  @IsOptional()
  @IsString()
  seatId?: string;

  @ApiProperty({ example: 2 }) @IsInt() @Min(1) @Max(10) quantity: number;
}

export class CreateReservationDto {
  @ApiProperty() @IsMongoId() eventId: string;

  @ApiProperty({ type: [ReservationItemDto] })
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => ReservationItemDto)
  items: ReservationItemDto[];
}
