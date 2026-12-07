import { BadRequestException, Injectable, PipeTransform } from '@nestjs/common';
import { isValidObjectId } from 'mongoose';

/** Valida ids de rota do MongoDB. Ex.: findOne(@Param('id', ParseObjectIdPipe) id: string) */
@Injectable()
export class ParseObjectIdPipe implements PipeTransform<string, string> {
  transform(value: string): string {
    if (!isValidObjectId(value)) throw new BadRequestException(`Id inválido: ${value}`);
    return value;
  }
}
