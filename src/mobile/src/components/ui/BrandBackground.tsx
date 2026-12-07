import { Image, StyleSheet, View } from 'react-native';

/**
 * Plano de fundo das telas de identidade: a arte oficial da marca (folha
 * verde-limão + picote do ingresso), ancorada no canto superior esquerdo e
 * repetida, girada, no canto inferior direito — como nos wireframes. Puramente
 * decorativa: fica atrás do conteúdo e não captura toques.
 */
export function BrandBackground() {
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Image source={require('../../../assets/detalhe-auth.png')} style={styles.topLeft} resizeMode="contain" />
      <Image source={require('../../../assets/detalhe-auth.png')} style={styles.bottomRight} resizeMode="contain" />
    </View>
  );
}

const W = 96;
const H = 308; // mantém a proporção 64x205 da arte

const styles = StyleSheet.create({
  topLeft: { position: 'absolute', top: 0, left: 0, width: W, height: H },
  bottomRight: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: W,
    height: H,
    transform: [{ rotate: '180deg' }],
  },
});
