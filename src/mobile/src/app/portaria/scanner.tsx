import { Redirect, router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { CheckinScanner } from '@/features/checkin/CheckinScanner';

/** Tela de Validação de Entrada (RF-117 / RF-118). */
export default function ScannerScreen() {
  const { eventId, title, camera } = useLocalSearchParams<{ eventId: string; title: string; camera?: string }>();
  const [focused, setFocused] = useState(true);

  // Desliga a câmera quando a tela sai de foco (economiza bateria do operador).
  useFocusEffect(
    useCallback(() => {
      setFocused(true);
      return () => setFocused(false);
    }, []),
  );

  if (!eventId) return <Redirect href="/portaria" />;

  return (
    <CheckinScanner
      key={eventId}
      eventId={eventId}
      eventTitle={title ?? 'Evento'}
      active={focused}
      startCameraOnOpen={camera === 'on'}
      onChangeEvent={() => (router.canGoBack() ? router.back() : router.replace('/portaria'))}
    />
  );
}
