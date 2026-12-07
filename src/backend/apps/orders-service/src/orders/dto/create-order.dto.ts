import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsMongoId, IsOptional, IsString, MaxLength } from 'class-validator';

export class CreateOrderDto {
  @ApiProperty({ description: 'Reserva PENDING criada no inventory-service' })
  @IsMongoId()
  reservationId: string;

  @ApiPropertyOptional({ description: 'URL de retorno após pagamento aprovado (ex.: deep link do app mobile)' })
  @IsOptional()
  @IsString()
  @MaxLength(512)
  successRedirectUrl?: string;

  @ApiPropertyOptional({ description: 'URL de retorno após cancelamento do pagamento' })
  @IsOptional()
  @IsString()
  @MaxLength(512)
  cancelRedirectUrl?: string;
}
