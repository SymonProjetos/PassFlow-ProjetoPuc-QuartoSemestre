import type { Metadata } from 'next';
import { RegisterForm } from './RegisterForm';

export const metadata: Metadata = { title: 'Crie a sua conta' };

export default function CadastroPage() {
  return <RegisterForm />;
}
