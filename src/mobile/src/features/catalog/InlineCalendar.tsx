import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

interface InlineCalendarProps {
  value: string;
  onChange: (dateStr: string) => void;
}

const WEEK_DAYS = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];

export function InlineCalendar({ value, onChange }: InlineCalendarProps) {
  const [cursor, setCursor] = useState(() => new Date());
  const year = cursor.getFullYear();
  const month = cursor.getMonth();

  const firstWeekday = new Date(year, month, 1).getDay();
  const totalDays = new Date(year, month + 1, 0).getDate();
  const monthTitle = cursor.toLocaleDateString('pt-BR', {
    month: 'long',
    year: 'numeric',
  });

  const cells: (number | null)[] = [
    ...Array(firstWeekday).fill(null),
    ...Array.from({ length: totalDays }, (_, i) => i + 1),
  ];

  function handleSelectDay(day: number) {
    const dd = String(day).padStart(2, '0');
    const mm = String(month + 1).padStart(2, '0');
    onChange(`${dd}/${mm}/${year}`);
  }

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <Pressable
          onPress={() => setCursor(new Date(year, month - 1, 1))}
          style={styles.navBtn}
        >
          <Ionicons color="#002E62" name="chevron-back" size={18} />
        </Pressable>

        <Text style={styles.monthText}>{monthTitle}</Text>

        <Pressable
          onPress={() => setCursor(new Date(year, month + 1, 1))}
          style={styles.navBtn}
        >
          <Ionicons color="#002E62" name="chevron-forward" size={18} />
        </Pressable>
      </View>

      <View style={styles.weekRow}>
        {WEEK_DAYS.map((day, idx) => (
          <Text key={idx} style={styles.weekLabel}>
            {day}
          </Text>
        ))}
      </View>

      <View style={styles.daysGrid}>
        {cells.map((day, idx) => {
          if (!day) {
            return <View key={`empty-${idx}`} style={styles.dayCell} />;
          }

          const formatted = `${String(day).padStart(2, '0')}/${String(month + 1).padStart(2, '0')}/${year}`;
          const isSelected = value === formatted;

          return (
            <View key={day} style={styles.dayCell}>
              <Pressable
                onPress={() => handleSelectDay(day)}
                style={[styles.dayBtn, isSelected && styles.dayBtnSelected]}
              >
                <Text style={[styles.dayText, isSelected && styles.dayTextSelected]}>
                  {day}
                </Text>
              </Pressable>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    marginTop: 8,
    padding: 14,
    borderRadius: 16,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  navBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  monthText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#002E62',
    textTransform: 'capitalize',
  },
  weekRow: {
    flexDirection: 'row',
    marginBottom: 6,
  },
  weekLabel: {
    width: '14.28%',
    textAlign: 'center',
    fontSize: 11,
    fontWeight: '700',
    color: 'rgba(0, 46, 98, 0.5)',
  },
  daysGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  dayCell: {
    width: '14.28%',
    alignItems: 'center',
    marginVertical: 2,
  },
  dayBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayBtnSelected: {
    backgroundColor: '#A5C63A',
  },
  dayText: {
    fontSize: 13,
    fontWeight: '500',
    color: '#002E62',
  },
  dayTextSelected: {
    fontWeight: '700',
    color: '#002E62',
  },
});