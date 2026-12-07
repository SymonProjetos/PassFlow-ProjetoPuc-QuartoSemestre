import { useState } from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { Checkbox, PasswordField, TextField } from '../fields';

describe('PasswordField', () => {
  it('oculta a senha por padrão e alterna a visibilidade', async () => {
    await render(<PasswordField label="Senha" placeholder="senha" value="segredo" onChangeText={() => {}} />);
    // Re-consulta após cada toque: o nó muda a cada re-render.
    expect(screen.getByPlaceholderText('senha').props.secureTextEntry).toBe(true);

    await fireEvent.press(screen.getByLabelText('Mostrar senha'));
    expect(screen.getByPlaceholderText('senha').props.secureTextEntry).toBe(false);
    await fireEvent.press(screen.getByLabelText('Ocultar senha'));
    expect(screen.getByPlaceholderText('senha').props.secureTextEntry).toBe(true);
  });
});

describe('TextField', () => {
  it('bloqueia a edição quando locked e exibe o erro', async () => {
    await render(<TextField label="CPF" placeholder="cpf" value="x" locked error="Campo inválido" />);
    expect(screen.getByPlaceholderText('cpf').props.editable).toBe(false);
    expect(screen.getByText('Campo inválido')).toBeTruthy();
  });
});

describe('Checkbox', () => {
  it('alterna o estado ao ser pressionado', async () => {
    function Host() {
      const [on, setOn] = useState(false);
      return (
        <Checkbox checked={on} onChange={setOn}>
          Lembrar de mim
        </Checkbox>
      );
    }
    await render(<Host />);
    expect(screen.getByRole('checkbox').props.accessibilityState.checked).toBe(false);
    await fireEvent.press(screen.getByRole('checkbox'));
    expect(screen.getByRole('checkbox').props.accessibilityState.checked).toBe(true);
  });
});
