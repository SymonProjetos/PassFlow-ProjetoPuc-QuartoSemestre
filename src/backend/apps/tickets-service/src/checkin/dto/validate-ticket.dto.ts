import { ApiProperty } from '@nestjs/swagger';
import { IsMongoId, IsOptional, IsString, Length } from 'class-validator';

export class ValidateTicketDto {
  @ApiProperty({ description: 'Conteúdo lido do QR code' })
  @IsString()
  @Length(16, 64)
  code: string;

  @ApiProperty({
    required: false,
    description: 'Evento em que o operador está (Tela de seleção de portaria)',
  })
  @IsOptional()
  @IsMongoId()
  eventId?: string;
}
