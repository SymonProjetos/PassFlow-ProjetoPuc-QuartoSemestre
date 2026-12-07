import { ApiProperty } from '@nestjs/swagger';
import { UserRole } from '@passflow/common';
import { IsEmail, IsIn, IsString, MaxLength, MinLength } from 'class-validator';
import { Trim } from './trim';

export const STAFF_ROLES = [UserRole.GATE_OPERATOR, UserRole.BOX_OFFICE] as const;

export class CreateStaffUserDto {
  @ApiProperty() @Trim() @IsString() @MinLength(2) @MaxLength(120) name: string;
  @ApiProperty() @IsEmail() email: string;
  @ApiProperty() @IsString() @MinLength(8) @MaxLength(72) password: string;
  @ApiProperty({ enum: STAFF_ROLES }) @IsIn(STAFF_ROLES) role: (typeof STAFF_ROLES)[number];
}
