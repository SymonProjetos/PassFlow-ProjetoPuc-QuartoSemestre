import { ApiProperty } from '@nestjs/swagger';
import { IsEmail } from 'class-validator';

export class TransferTicketDto {
  @ApiProperty({ description: 'E-mail do destinatário (precisa ter conta no PassFlow)' })
  @IsEmail()
  recipientEmail: string;
}
