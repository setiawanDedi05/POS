import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Button } from '../../../shared/ui/Button';
import { Icon } from '../../../shared/ui/Icon';
import { Page } from '../../../shared/ui/Page';
import { Sheet } from '../../../shared/ui/Sheet';
import { ui } from '../../../shared/ui/styles';
import { colors } from '../../../shared/ui/theme';

type HistoryDatePickerProps = {
  value: { start: string; end: string };
  onSelect: (range: { start: string; end: string }) => void;
  onClose: () => void;
};

export function HistoryDatePicker({ value, onSelect, onClose }: HistoryDatePickerProps) {
  const [start, setStart] = useState(value.start);
  const [end, setEnd] = useState(value.end);
  const [editing, setEditing] = useState<'start' | 'end'>('start');
  const [month, setMonth] = useState(value.start.slice(0, 7));
  const format = (date: string) =>
    new Date(`${date}T00:00:00Z`).toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      timeZone: 'UTC',
    });
  const first = new Date(`${month}-01T00:00:00Z`);
  const offset = (first.getUTCDay() + 6) % 7;
  const last = new Date(first);
  last.setUTCMonth(last.getUTCMonth() + 1, 0);
  function move(change: number) {
    const date = new Date(first);
    date.setUTCMonth(date.getUTCMonth() + change);
    if (date.getUTCFullYear() >= 1 && date.getUTCFullYear() <= 9999) {
      setMonth(date.toISOString().slice(0, 7));
    }
  }
  return (
    <Sheet title="Rentang tanggal" onClose={onClose}>
      <Page>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          {(['start', 'end'] as const).map((field) => (
            <Pressable
              key={field}
              accessibilityRole="button"
              accessibilityState={{ selected: editing === field }}
              onPress={() => {
                setEditing(field);
                setMonth((field === 'start' ? start : end).slice(0, 7));
              }}
              style={({ pressed }) => [
                {
                  flex: 1,
                  gap: 5,
                  padding: 12,
                  minHeight: 64,
                  borderRadius: 14,
                  borderWidth: 1,
                  borderColor: editing === field ? colors.primary : colors.border,
                  backgroundColor: editing === field ? colors.lavender : colors.paper,
                },
                pressed && ui.pressed,
              ]}
            >
              <Text style={ui.label}>{field === 'start' ? 'Tanggal mulai' : 'Tanggal akhir'}</Text>
              <Text
                style={[ui.productName, { color: editing === field ? colors.primary : colors.ink }]}
              >
                {format(field === 'start' ? start : end)}
              </Text>
            </Pressable>
          ))}
        </View>
        <Text style={ui.muted}>
          Pilih tanggal {editing === 'start' ? 'mulai' : 'akhir'} pada kalender. Kedua tanggal
          termasuk dalam hasil.
        </Text>
        <View style={ui.between}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Bulan sebelumnya"
            onPress={() => move(-1)}
            style={{ width: 48, height: 48, alignItems: 'center', justifyContent: 'center' }}
          >
            <Icon name="backSmall" />
          </Pressable>
          <Text accessibilityRole="header" style={ui.heading}>
            {first.toLocaleDateString('id-ID', { month: 'long', year: 'numeric', timeZone: 'UTC' })}
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Bulan berikutnya"
            onPress={() => move(1)}
            style={{ width: 48, height: 48, alignItems: 'center', justifyContent: 'center' }}
          >
            <Icon name="forward" />
          </Pressable>
        </View>
        <View style={{ flexDirection: 'row' }}>
          {['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'].map((day) => (
            <Text key={day} style={[ui.muted, { width: '14.2857%', textAlign: 'center' }]}>
              {day}
            </Text>
          ))}
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
          {Array.from({ length: offset + last.getUTCDate() }, (_, index) => {
            const day = index - offset + 1;
            if (day < 1) {
              return <View key={index} style={{ width: '14.2857%', height: 48 }} />;
            }
            const date = `${month}-${String(day).padStart(2, '0')}`;
            const active = date === start || date === end;
            const inRange = date > start && date < end;
            return (
              <Pressable
                key={index}
                accessibilityRole="button"
                accessibilityLabel={new Date(`${date}T00:00:00Z`).toLocaleDateString('id-ID', {
                  day: 'numeric',
                  month: 'long',
                  year: 'numeric',
                  timeZone: 'UTC',
                })}
                accessibilityState={{ selected: active }}
                onPress={() => {
                  if (editing === 'start') {
                    setStart(date);
                    setEditing('end');
                  } else {
                    setEnd(date);
                  }
                }}
                style={({ pressed }) => [
                  {
                    width: '14.2857%',
                    minHeight: 48,
                    borderRadius: 12,
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: active
                      ? colors.primary
                      : inRange
                        ? colors.lavender
                        : 'transparent',
                  },
                  pressed && ui.pressed,
                ]}
              >
                <Text
                  style={{
                    fontSize: 15,
                    fontWeight: active ? '700' : '400',
                    color: active ? colors.white : colors.ink,
                  }}
                >
                  {day}
                </Text>
              </Pressable>
            );
          })}
        </View>
        {end < start && (
          <Text accessibilityLiveRegion="polite" style={ui.error}>
            Tanggal akhir tidak boleh sebelum tanggal mulai.
          </Text>
        )}
        <Button
          title="Terapkan rentang"
          disabled={end < start}
          onPress={() => {
            if (end >= start) {
              onSelect({ start, end });
            }
          }}
        />
      </Page>
    </Sheet>
  );
}
