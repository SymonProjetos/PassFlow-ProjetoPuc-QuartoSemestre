import { useLocalSearchParams } from 'expo-router';
import OrganizerDashboardScreen from '@/features/dashboard/OrganizerDashboardScreen';

/** Rota do dashboard mobile do organizador (RF-119). */
export default function PainelIndexRoute() {
  const { eventId } = useLocalSearchParams<{ eventId?: string }>();
  return <OrganizerDashboardScreen initialEventId={eventId} />;
}
