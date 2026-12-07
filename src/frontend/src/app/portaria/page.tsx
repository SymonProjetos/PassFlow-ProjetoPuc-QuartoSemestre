import { redirect } from 'next/navigation';
import { AppRoutes } from '@/utils/enums/app-routes.enum';

/** Compatibilidade com links e favoritos anteriores à mudança para o painel. */
export default function LegacyPortariaPage() {
  redirect(AppRoutes.GATE);
}
