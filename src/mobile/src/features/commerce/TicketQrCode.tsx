import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import { colors, radius, spacing } from '@/theme';
import { formatClockTime, formatTicketCode } from './format';

/** QR Code do ingresso com camada visual anti-print e relógio ao vivo (RF-114). */
export function TicketQrCode({ code }: { code: string }) {
  const [now, setNow] = useState(() => new Date());
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const slideAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const clockTimer = setInterval(() => {
      setNow(new Date());
    }, 1000);

    const pulseLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 0.35,
          duration: 750,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 750,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ]),
    );

    const slideLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(slideAnim, {
          toValue: 1,
          duration: 1800,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(slideAnim, {
          toValue: 0,
          duration: 1800,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ]),
    );

    pulseLoop.start();
    slideLoop.start();

    return () => {
      clearInterval(clockTimer);
      pulseLoop.stop();
      slideLoop.stop();
    };
  }, [pulseAnim, slideAnim]);

  const barTranslateX = slideAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 152],
  });

  return (
    <View style={styles.container}>
      <View style={styles.liveBadge}>
        <Animated.View style={[styles.liveDot, { opacity: pulseAnim }]} />
        <Text style={styles.liveText}>Ingresso ativo ao vivo</Text>
      </View>

      <View style={styles.qrFrame}>
        <QRCode
          value={code}
          size={220}
          ecl="M"
          quietZone={16}
          color={colors.primary}
          backgroundColor={colors.surface}
        />
      </View>

      <View style={styles.antiPrintTrack}>
        <Animated.View
          style={[
            styles.antiPrintBar,
            { transform: [{ translateX: barTranslateX }] },
          ]}
        />
      </View>

      <Text style={styles.clockText}>Horário oficial: {formatClockTime(now)}</Text>

      <View style={styles.codeBox}>
        <Text style={styles.codeLabel}>CÓDIGO DO INGRESSO</Text>
        <Text style={styles.codeValue}>{formatTicketCode(code)}</Text>
      </View>

      <Text style={styles.helperText}>
        Apresente este código com o brilho da tela no máximo para facilitar a leitura na portaria.
        Capturas de tela não garantem acesso.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    alignItems: 'center',
    gap: spacing.sm + 4,
  },
  liveBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + 2,
    backgroundColor: colors.accentSoft,
    borderWidth: 1,
    borderColor: colors.accent,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
  },
  liveDot: {
    width: 8,
    height: 8,
    borderRadius: radius.pill,
    backgroundColor: colors.success,
  },
  liveText: {
    color: colors.accentText,
    fontSize: 12,
    fontWeight: '800',
  },
  qrFrame: {
    padding: spacing.sm,
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.primary,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  antiPrintTrack: {
    width: 220,
    height: 6,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceAlt,
    overflow: 'hidden',
  },
  antiPrintBar: {
    width: 68,
    height: 6,
    borderRadius: radius.pill,
    backgroundColor: colors.accentStrong,
  },
  clockText: {
    color: colors.primary,
    fontSize: 12,
    fontWeight: '700',
  },
  codeBox: {
    width: '100%',
    backgroundColor: colors.surfaceTint,
    borderRadius: radius.md,
    paddingVertical: spacing.sm + 4,
    paddingHorizontal: spacing.md,
    alignItems: 'center',
    gap: 4,
  },
  codeLabel: {
    color: colors.textMuted,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  codeValue: {
    color: colors.primary,
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: 0.8,
    textAlign: 'center',
  },
  helperText: {
    color: colors.textMuted,
    fontSize: 12,
    lineHeight: 18,
    textAlign: 'center',
  },
});
