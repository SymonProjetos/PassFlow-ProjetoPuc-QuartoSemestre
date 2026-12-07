import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsDateString,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  IsUrl,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { EventKind } from '../event.schema';

export class VenueDto {
  @ApiProperty({ example: 'Mineirão', maxLength: 160 }) @IsString() @MaxLength(160) name: string;
  @ApiPropertyOptional({ maxLength: 300 }) @IsOptional() @IsString() @MaxLength(300) address?: string;
  @ApiPropertyOptional({ example: '1000', maxLength: 20 }) @IsOptional() @IsString() @MaxLength(20) number?: string;
  @ApiPropertyOptional({ example: 'Bloco B, Piso 2', maxLength: 120 }) @IsOptional() @IsString() @MaxLength(120) complement?: string;
  @ApiPropertyOptional({ example: 'SP', maxLength: 2 }) @IsOptional() @IsString() @MaxLength(2) state?: string;
  @ApiPropertyOptional({ example: '01001-000', maxLength: 9 }) @IsOptional() @IsString() @MaxLength(9) cep?: string;
  @ApiProperty({ example: 'Belo Horizonte', maxLength: 100 }) @IsString() @MaxLength(100) city: string;
}

export class SeatDto {
  @ApiProperty({ example: 'F12', maxLength: 32 }) @IsString() @MaxLength(32) code: string;
  @ApiPropertyOptional({ example: 'F', maxLength: 16 }) @IsOptional() @IsString() @MaxLength(16) row?: string;
  @ApiPropertyOptional({ example: 12 }) @IsOptional() @IsInt() number?: number;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() accessible?: boolean;
  @ApiPropertyOptional({ default: true, description: 'Disponibilidade definida pelo organizador' }) @IsOptional() @IsBoolean() available?: boolean;
}

export class TicketVariationDto {
  @ApiProperty({ example: 'Inteira', maxLength: 80 }) @IsString() @MaxLength(80) name: string;
  @ApiProperty({ example: 15000, description: 'Preço em centavos' }) @IsInt() @Min(0) priceCents: number;
  @ApiPropertyOptional({ example: 100 }) @IsOptional() @IsInt() @Min(1) maxQty?: number;
}

export class TicketBatchDto {
  @ApiProperty({ example: 'Lote 1', maxLength: 100 }) @IsString() @MaxLength(100) name: string;
  @ApiProperty({ example: 500 }) @IsInt() @Min(1) totalQty: number;
  @ApiProperty({ type: [TicketVariationDto] }) @IsArray() @ArrayMinSize(1) @ValidateNested({ each: true }) @Type(() => TicketVariationDto) variations: TicketVariationDto[];
}

export class SectorDto {
  @ApiProperty({ example: 'Pista', maxLength: 100 }) @IsString() @MaxLength(100) name: string;
  @ApiProperty({ example: 5000 }) @IsInt() @Min(1) capacity: number;
  @ApiProperty({ example: 15000, description: 'Preço em centavos' })
  @IsInt()
  @Min(0)
  priceCents: number;

  @ApiPropertyOptional({ type: [SeatDto], description: 'Obrigatório em eventos "seated"' })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => SeatDto)
  seats?: SeatDto[];

  @ApiPropertyOptional({ type: [TicketBatchDto] })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => TicketBatchDto)
  ticketBatches?: TicketBatchDto[];
}

export class CreateEventDto {
  @ApiProperty({ example: 'Festival de Inverno', maxLength: 120 }) @IsString() @MaxLength(120) title: string;
  @ApiPropertyOptional({ maxLength: 10000 }) @IsOptional() @IsString() @MaxLength(10000) description?: string;
  @ApiProperty({ example: 'show', maxLength: 80 }) @IsString() @MaxLength(80) category: string;
  @ApiProperty({ enum: EventKind }) @IsEnum(EventKind) kind: EventKind;

  @ApiProperty({ type: VenueDto })
  @ValidateNested()
  @Type(() => VenueDto)
  venue: VenueDto;

  @ApiProperty({ example: '2026-12-10T20:00:00-03:00' }) @IsDateString() startsAt: string;
  @ApiPropertyOptional() @IsOptional() @IsDateString() endsAt?: string;
  @ApiPropertyOptional({ maxLength: 2048 }) @IsOptional() @IsUrl() @MaxLength(2048) imageUrl?: string;

  @ApiProperty({ type: [SectorDto] })
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => SectorDto)
  sectors: SectorDto[];
}
