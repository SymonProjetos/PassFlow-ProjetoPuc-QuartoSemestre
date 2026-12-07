import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { CreateStaffUserDto } from '../../users/dto/create-staff-user.dto';
import { UpdateProfileDto } from '../../users/dto/update-profile.dto';
import { RegisterDto } from './register.dto';

/** Mesmo processo do ValidationPipe global: transforma e depois valida. */
async function check<T extends object>(cls: new () => T, body: object) {
  const dto = plainToInstance(cls, body);
  const errors = await validate(dto, { whitelist: true, forbidNonWhitelisted: true });
  return { dto, fields: errors.map((e) => e.property) };
}

describe('Validação dos DTOs de identidade (RF-101, RF-102)', () => {
  const valid = { name: 'Mariana Lopes', email: 'mariana@email.com', password: 'senhaForte123' };

  describe('RegisterDto', () => {
    it('aceita cadastro de cliente sem informar o perfil', async () => {
      expect((await check(RegisterDto, valid)).fields).toEqual([]);
    });

    it('remove espaços nas pontas do nome', async () => {
      const { dto, fields } = await check(RegisterDto, { ...valid, name: '  Mariana  ' });
      expect(fields).toEqual([]);
      expect(dto.name).toBe('Mariana');
    });

    it('rejeita nome só com espaços (antes virava erro 500 no banco)', async () => {
      expect((await check(RegisterDto, { ...valid, name: '     ' })).fields).toEqual(['name']);
    });

    it('rejeita e-mail inválido e senha curta', async () => {
      const { fields } = await check(RegisterDto, { ...valid, email: 'x', password: '123' });
      expect(fields.sort()).toEqual(['email', 'password']);
    });

    it('rejeita senha acima do limite do bcrypt (72)', async () => {
      expect((await check(RegisterDto, { ...valid, password: 'a'.repeat(73) })).fields).toEqual([
        'password',
      ]);
    });

    it('aceita CPF com máscara e guarda só os dígitos', async () => {
      const { dto, fields } = await check(RegisterDto, { ...valid, document: '111.444.777-35' });
      expect(fields).toEqual([]);
      expect(dto.document).toBe('11144477735');
    });

    it('aceita CNPJ com máscara e guarda só os dígitos', async () => {
      const { dto, fields } = await check(RegisterDto, {
        ...valid,
        document: '11.222.333/0001-81',
      });
      expect(fields).toEqual([]);
      expect(dto.document).toBe('11222333000181');
    });

    it('rejeita CPF com dígito verificador errado', async () => {
      const { fields } = await check(RegisterDto, { ...valid, document: '111.444.777-00' });
      expect(fields).toEqual(['document']);
    });

    it('exige o documento do organizador (recebe o repasse das vendas)', async () => {
      const { fields } = await check(RegisterDto, { ...valid, role: 'organizer' });
      expect(fields).toEqual(['document']);
    });

    it('não exige documento do cliente', async () => {
      expect((await check(RegisterDto, { ...valid, role: 'customer' })).fields).toEqual([]);
    });

    it('não permite se cadastrar como admin ou equipe', async () => {
      for (const role of ['admin', 'gate_operator', 'box_office']) {
        expect((await check(RegisterDto, { ...valid, role })).fields).toEqual(['role']);
      }
      expect(
        (await check(RegisterDto, { ...valid, role: 'organizer', document: '11144477735' })).fields,
      ).toEqual([]);
    });
  });

  describe('UpdateProfileDto', () => {
    it('rejeita nome só com espaços', async () => {
      expect((await check(UpdateProfileDto, { name: '   ' })).fields).toEqual(['name']);
    });

    it('rejeita campos fora do contrato (ex.: trocar o próprio perfil)', async () => {
      expect((await check(UpdateProfileDto, { role: 'admin' })).fields).toEqual(['role']);
    });
  });

  describe('CreateStaffUserDto', () => {
    it('rejeita nome só com espaços e perfil que não é de equipe', async () => {
      const { fields } = await check(CreateStaffUserDto, { ...valid, name: '  ', role: 'admin' });
      expect(fields.sort()).toEqual(['name', 'role']);
    });
  });
});
