import { FlatList, Text, View } from 'react-native';
import type { PairedPrinter } from '../../../shared/adapters/PosDevice';
import { Button } from '../../../shared/ui/Button';
import { Empty } from '../../../shared/ui/Empty';
import { Sheet } from '../../../shared/ui/Sheet';
import { useTheme } from '../../../shared/ui/ThemeProvider';

type PrinterPickerProps = {
  printers: PairedPrinter[];
  address: string;
  busy: boolean;
  onChoose: (printer: PairedPrinter) => void;
  onRefresh: () => void;
  onClose: () => void;
};

export function PrinterPicker({
  printers,
  address,
  busy,
  onChoose,
  onRefresh,
  onClose,
}: PrinterPickerProps) {
  const { ui } = useTheme();

  return (
    <Sheet title="Pilih printer Bluetooth" onClose={onClose} busy={busy}>
      <FlatList
        data={printers}
        keyExtractor={(p) => p.address}
        contentContainerStyle={ui.page}
        ListHeaderComponent={
          <View style={{ gap: 12 }}>
            <Text style={ui.muted}>
              Pasangkan printer melalui pengaturan Bluetooth Android terlebih dahulu. Pilih printer
              thermal 58 mm Classic ESC/POS yang sesuai.
            </Text>
            <Button icon="history" title="Muat ulang printer" disabled={busy} onPress={onRefresh} />
          </View>
        }
        ListEmptyComponent={
          <Empty
            icon="printer"
            title="Belum ada perangkat paired"
            body="Pasangkan printer di pengaturan Bluetooth Android, lalu muat ulang."
          />
        }
        renderItem={({ item }) => (
          <Button
            title={`${item.name}\n${item.address}`}
            disabled={busy}
            variant={item.address === address ? 'primary' : 'secondary'}
            onPress={() => onChoose(item)}
          />
        )}
      />
    </Sheet>
  );
}
