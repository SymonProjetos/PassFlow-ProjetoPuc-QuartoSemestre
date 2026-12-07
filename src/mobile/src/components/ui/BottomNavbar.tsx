import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Platform } from 'react-native';
import { usePathname, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../contexts/AuthContext';

type NavItem = {
  key: string;
  label: string;
  route: string;
  iconOutline: keyof typeof Ionicons.glyphMap;
  iconFilled: keyof typeof Ionicons.glyphMap;
  matchPrefixes: string[];
  exact?: boolean;
};

const BUYER_TABS: NavItem[] = [
  {
    key: 'inicio',
    label: 'Início',
    route: '/',
    iconOutline: 'home-outline',
    iconFilled: 'home',
    matchPrefixes: ['/', '/eventos'],
  },
  {
    key: 'ingressos',
    label: 'Ingressos',
    route: '/carteira',
    iconOutline: 'ticket-outline',
    iconFilled: 'ticket',
    matchPrefixes: ['/carteira'],
  },
  {
    key: 'perfil',
    label: 'Perfil',
    route: '/minha-conta',
    iconOutline: 'person-outline',
    iconFilled: 'person',
    matchPrefixes: ['/minha-conta'],
  },
];

const ORGANIZER_ADMIN_TABS: NavItem[] = [
  {
    key: 'inicio',
    label: 'Início',
    route: '/painel',
    iconOutline: 'home-outline',
    iconFilled: 'home',
    matchPrefixes: ['/painel'],
    exact: true,
  },
  {
    key: 'eventos',
    label: 'Eventos',
    route: '/gestao-eventos',
    iconOutline: 'calendar-outline',
    iconFilled: 'calendar',
    matchPrefixes: ['/gestao-eventos'],
  },
  {
    key: 'portaria',
    label: 'Portaria',
    route: '/portaria',
    iconOutline: 'qr-code-outline',
    iconFilled: 'qr-code',
    matchPrefixes: ['/portaria'],
  },
  {
    key: 'vendas',
    label: 'Vendas',
    route: '/vendas',
    iconOutline: 'logo-usd',
    iconFilled: 'logo-usd',
    matchPrefixes: ['/vendas', '/financeiro'],
  },
  {
    key: 'perfil',
    label: 'Perfil',
    route: '/minha-conta',
    iconOutline: 'person-outline',
    iconFilled: 'person',
    matchPrefixes: ['/minha-conta'],
  },
];

const OPERATOR_TABS: NavItem[] = [
  {
    key: 'inicio',
    label: 'Início',
    route: '/painel',
    iconOutline: 'home-outline',
    iconFilled: 'home',
    matchPrefixes: ['/painel'],
    exact: true,
  },
  {
    key: 'portaria',
    label: 'Portaria',
    route: '/portaria',
    iconOutline: 'qr-code-outline',
    iconFilled: 'qr-code',
    matchPrefixes: ['/portaria'],
  },
  {
    key: 'perfil',
    label: 'Perfil',
    route: '/minha-conta',
    iconOutline: 'person-outline',
    iconFilled: 'person',
    matchPrefixes: ['/minha-conta'],
  },
];

// Rotas onde a barra inferior não deve aparecer (fluxos de autenticação e checkout)
const HIDDEN_ROUTES = ['/login', '/cadastro', '/esqueci-senha', '/checkout', '/comprar', '/pagamento'];

function getTabsForRole(role?: string): NavItem[] {
  const normalized = (role ?? '').toLowerCase();

  if (
    normalized === 'admin' ||
    normalized === 'administrator' ||
    normalized === 'organizer' ||
    normalized === 'organizador' ||
    normalized === 'org_admin'
  ) {
    return ORGANIZER_ADMIN_TABS;
  }

  if (
    normalized === 'operator' ||
    normalized === 'gate_operator' ||
    normalized === 'staff' ||
    normalized === 'portaria'
  ) {
    return OPERATOR_TABS;
  }

  return BUYER_TABS;
}

export function BottomNavbar() {
  const pathname = usePathname();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();

  // Oculta em telas de login/cadastro/checkout
  if (HIDDEN_ROUTES.some((route) => pathname === route || pathname.startsWith(`${route}/`))) {
    return null;
  }

  const tabs = getTabsForRole(user?.role);

  const handlePress = (item: NavItem) => {
    if (!user && item.key !== 'inicio') {
      router.push('/login');
      return;
    }
    if (pathname !== item.route) {
      router.push(item.route as any);
    }
  };

  const isTabActive = (item: NavItem) => {
    if (item.exact) {
      return pathname === item.route;
    }
    if (item.route === '/') {
      return pathname === '/' || pathname.startsWith('/eventos');
    }
    return item.matchPrefixes.some(
      (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
    );
  };

  return (
    <View
      style={[
        styles.container,
        { paddingBottom: Math.max(insets.bottom, 8) },
      ]}
    >
      {tabs.map((item) => {
        const active = isTabActive(item);
        const color = active ? '#002E62' : '#5C7694';

        return (
          <TouchableOpacity
            key={item.key}
            style={styles.tab}
            activeOpacity={0.75}
            onPress={() => handlePress(item)}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
          >
            {/* Indicador verde-limão no topo da aba ativa */}
            <View style={[styles.activeIndicator, active && styles.activeIndicatorVisible]} />

            <Ionicons
              name={active ? item.iconFilled : item.iconOutline}
              size={22}
              color={color}
              style={styles.icon}
            />
            <Text style={[styles.label, active && styles.labelActive]}>
              {item.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E8EEF5',
    paddingTop: 0,
    ...Platform.select({
      ios: {
        shadowColor: '#002E62',
        shadowOffset: { width: 0, height: -3 },
        shadowOpacity: 0.08,
        shadowRadius: 8,
      },
      android: {
        elevation: 12,
      },
      web: {
        boxShadow: '0 -2px 10px rgba(0, 46, 98, 0.08)',
      },
    }),
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 8,
    position: 'relative',
  },
  activeIndicator: {
    position: 'absolute',
    top: 0,
    width: 36,
    height: 3,
    borderBottomLeftRadius: 3,
    borderBottomRightRadius: 3,
    backgroundColor: 'transparent',
  },
  activeIndicatorVisible: {
    backgroundColor: '#94C11F',
  },
  icon: {
    marginBottom: 3,
  },
  label: {
    fontSize: 11,
    fontWeight: '500',
    color: '#5C7694',
  },
  labelActive: {
    fontWeight: '700',
    color: '#002E62',
  },
});