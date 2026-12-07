import { StyleSheet, Text, View } from 'react-native';
import { colors } from '@/theme';
import { avatarInitial } from '@/utils/roles';

/**
 * Avatar circular com a inicial do nome — fundo azul-marinho e letra verde-limão,
 * como nos wireframes de "Meu Perfil" e "Gestão de Equipe". A variante `muted` é
 * usada para membros ainda pendentes/convidados.
 */
export function Avatar({
  name,
  size = 56,
  muted = false,
}: {
  name: string;
  size?: number;
  muted?: boolean;
}) {
  return (
    <View
      style={[
        styles.circle,
        { width: size, height: size, borderRadius: size / 2 },
        muted && styles.muted,
      ]}
    >
      <Text style={[styles.initial, { fontSize: size * 0.4 }, muted && styles.initialMuted]}>
        {avatarInitial(name)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  circle: {
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  muted: { backgroundColor: colors.surfaceAlt },
  initial: { color: colors.accent, fontWeight: '800' },
  initialMuted: { color: colors.textMuted },
});
