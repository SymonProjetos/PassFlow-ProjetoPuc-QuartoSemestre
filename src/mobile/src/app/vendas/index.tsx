import { useLocalSearchParams } from 'expo-router';
import OrganizerSalesScreen from '@/features/sales/OrganizerSalesScreen';

/** Rota mobile da Gestão de Vendas (/vendas). */
export default function VendasIndexRoute() {
  const { eventId } = useLocalSearchParams<{ eventId?: string }>();
  return <OrganizerSalesScreen initialEventId={eventId} />;
}
