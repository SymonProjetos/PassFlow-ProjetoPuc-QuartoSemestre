import { Image, View } from 'react-native';

/** Proporção do logotipo completo da marca (assets/passflow-logo.png, 2076x378). */
const RATIO = 2076 / 378;

/**
 * Logotipo completo do PassFlow (símbolo do ingresso + "PassFlow"), usado inteiro
 * a partir do arquivo oficial da marca — sem recompor ícone e texto separados.
 */
export function Logo({ size = 'default' }: { size?: 'default' | 'small' }) {
  const height = size === 'small' ? 30 : 42;
  return (
    <View accessible accessibilityRole="image" accessibilityLabel="PassFlow">
      <Image
        source={require('../../../assets/passflow-logo.png')}
        style={{ height, width: height * RATIO }}
        resizeMode="contain"
      />
    </View>
  );
}
