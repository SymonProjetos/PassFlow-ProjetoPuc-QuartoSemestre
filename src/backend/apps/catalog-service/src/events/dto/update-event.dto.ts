import { ApiProperty, PartialType } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { ArrayMinSize, IsArray, ValidateNested } from 'class-validator';
import { CreateEventDto, SectorDto } from './create-event.dto';

/** PATCH /events/:id — atualiza todos os dados do evento enquanto estiver em rascunho. */
export class UpdateEventDto extends PartialType(CreateEventDto) {}

/** PUT /events/:id/sectors — capacidade por setor (RF-105) e mapa de assentos (RF-106). */
export class ReplaceSectorsDto {
  @ApiProperty({ type: [SectorDto] })
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => SectorDto)
  sectors: SectorDto[];
}
