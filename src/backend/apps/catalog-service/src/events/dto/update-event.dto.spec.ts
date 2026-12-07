import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { UpdateEventDto } from './update-event.dto';

describe('UpdateEventDto', () => {
  it('aceita kind e sectors no PATCH de edição do rascunho', async () => {
    const dto = plainToInstance(UpdateEventDto, {
      kind: 'sectored',
      sectors: [{
        name: 'Pista',
        capacity: 100,
        priceCents: 2500,
        ticketBatches: [{
          name: 'Lote 1',
          totalQty: 100,
          variations: [{ name: 'Inteira', priceCents: 2500 }],
        }],
      }],
    });

    await expect(validate(dto, { whitelist: true, forbidNonWhitelisted: true })).resolves.toHaveLength(0);
  });
});
