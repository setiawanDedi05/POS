import { DeferredSheet } from '../../../shared/ui/DeferredSheet';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import type { Store } from '../../../shared/data/store';
import { rupiah } from '../../../shared/domain/money';
import type { Product } from '../../../shared/domain/types';
import { Button } from '../../../shared/ui/Button';
import { Card } from '../../../shared/ui/Card';
import { Field } from '../../../shared/ui/Field';
import { IconButton } from '../../../shared/ui/IconButton';
import { Page } from '../../../shared/ui/Page';
import { Sheet } from '../../../shared/ui/Sheet';
import { showError } from '../../../shared/ui/showError';
import { useTheme } from '../../../shared/ui/ThemeProvider';

import {
  cancelVoiceOrder,
  listenVoiceOrder,
  openVoiceSettings,
  stopVoiceOrder,
} from '../data/voice';
import { createVoiceOrderParser } from '../domain/voiceOrder';

export type CustomPrefill = { name: string; qty: string; unit: string };
export type VoiceSelection = { product: Product; qty: number };

type Props = {
  store: Store;
  initialText?: string;
  autoListen?: boolean;
  onAddItems: (selections: VoiceSelection[], remainingText: string) => boolean;
  onCustom: (prefill: CustomPrefill, remainingText: string) => void;
  onClose: () => void;
};

export function VoiceOrderSheet(props: Props) {
  return (
    <DeferredSheet title="Catat dengan suara" onClose={props.onClose}>
      <VoiceOrderSheetContent {...props} />
    </DeferredSheet>
  );
}

function VoiceOrderSheetContent({
  store,
  initialText = '',
  autoListen = true,
  onAddItems,
  onCustom,
  onClose,
}: Props) {
  const { ui, colors } = useTheme();

  const [text, setText] = useState(initialText);
  const [listening, setListening] = useState(false);
  const [error, setError] = useState('');
  const [pickedIds, setPickedIds] = useState<Record<number, string | null>>({});
  const [qtyEdits, setQtyEdits] = useState<Record<number, number>>({});
  const [removed, setRemoved] = useState<Record<number, boolean>>({});
  const mounted = useRef(true);

  const products = useMemo(() => store.products(), [store]);
  const units = useMemo(() => store.units().map((u) => u.name), [store]);
  const parser = useMemo(() => createVoiceOrderParser(products, units), [products, units]);
  const parsed = useMemo(() => (listening ? [] : parser.parse(text)), [text, listening, parser]);

  async function startListening(append = false) {
    if (listening) {
      return;
    }
    const baseText = append ? text.trim() : '';
    setError('');
    setListening(true);
    try {
      const candidates = await listenVoiceOrder((partial) => {
        if (mounted.current && partial) {
          setText(baseText ? `${baseText}, ${partial}` : partial);
        }
      });
      if (!mounted.current) {
        return;
      }
      if (candidates.length) {
        const best = parser.best(candidates);
        setText(baseText ? `${baseText}, ${best.transcript}` : best.transcript);
        if (!append) {
          setPickedIds({});
          setQtyEdits({});
          setRemoved({});
        }
      } else if (append) {
        setText(baseText);
      }
    } catch (e) {
      if (mounted.current) {
        if (append) {
          setText(baseText);
        }
        setError((e as Error).message);
      }
    } finally {
      if (mounted.current) {
        setListening(false);
      }
    }
  }

  useEffect(() => {
    mounted.current = true;
    if (autoListen && !initialText.trim()) {
      startListening();
    }
    return () => {
      mounted.current = false;
      void cancelVoiceOrder();
    };
  }, []);

  function closeSheet() {
    if (listening) {
      void cancelVoiceOrder();
    }
    onClose();
  }

  function selectedProduct(index: number): Product | undefined {
    const item = parsed[index];
    if (!item) {
      return undefined;
    }
    if (index in pickedIds) {
      const chosenId = pickedIds[index];
      return chosenId ? item.matches.find((m) => m.product.id === chosenId)?.product : undefined;
    }
    return item.matches[0]?.product;
  }

  function itemQty(index: number): number {
    return qtyEdits[index] ?? parsed[index]?.qty ?? 1;
  }

  const activeIndices = parsed.map((_, index) => index).filter((index) => !removed[index]);
  const readySelections: VoiceSelection[] = [];
  const unmatchedTexts: string[] = [];
  for (const index of activeIndices) {
    const product = selectedProduct(index);
    if (product) {
      readySelections.push({ product, qty: itemQty(index) });
    } else {
      unmatchedTexts.push(parsed[index].raw);
    }
  }

  function addMatched() {
    if (!readySelections.length) {
      return;
    }
    const remainingText = unmatchedTexts.join(', ');
    if (!onAddItems(readySelections, remainingText) || !remainingText) {
      return;
    }
    setText(remainingText);
    setPickedIds({});
    setQtyEdits({});
    setRemoved({});
  }

  function openCustom(index: number) {
    const item = parsed[index];
    const remainingText = activeIndices
      .filter((i) => i !== index)
      .map((i) => parsed[i].raw)
      .join(', ');
    onCustom(
      { name: item.query, qty: String(itemQty(index)), unit: item.unit ?? 'pcs' },
      remainingText,
    );
  }

  return (
    <Sheet title="Catat dengan suara" onClose={closeSheet}>
      <Page>
        <Card tone={listening ? 'mint' : 'paper'}>
          {listening ? (
            <View style={{ gap: 12 }}>
              <View style={ui.row}>
                <ActivityIndicator color={colors.mintInk} />
                <Text style={[ui.heading, { color: colors.mintInk }]}>Mendengarkan…</Text>
              </View>
              <Text style={[ui.muted, { color: colors.mintInk }]}>
                Ucapkan nama produk, jumlah, dan satuan. Contoh: "sampurna mild 2 bungkus, aqua 1
                botol".
              </Text>
              <View style={ui.row}>
                <View style={ui.fill}>
                  <Button
                    fitLabel
                    icon="check"
                    title="Selesai bicara"
                    onPress={() => void stopVoiceOrder()}
                  />
                </View>
                <View style={ui.fill}>
                  <Button
                    fitLabel
                    icon="close"
                    title="Batal"
                    variant="secondary"
                    onPress={() => void cancelVoiceOrder()}
                  />
                </View>
              </View>
            </View>
          ) : (
            <View style={[ui.compactCard, { gap: 8 }]}>
              <Text style={ui.muted}>
                Sebutkan beberapa barang sekaligus (misal: "sampurna mild 2 bungkus aqua 1 botol"),
                atau ketuk Tambah suara untuk menambah ucapan lagi.
              </Text>
              {text.trim() ? (
                <View style={ui.row}>
                  <View style={ui.fill}>
                    <Button
                      fitLabel
                      icon="mic"
                      title="Tambah suara"
                      onPress={() => void startListening(true)}
                    />
                  </View>
                  <View style={ui.fill}>
                    <Button
                      fitLabel
                      icon="mic"
                      title="Ucapkan ulang"
                      variant="secondary"
                      onPress={() => void startListening(false)}
                    />
                  </View>
                </View>
              ) : (
                <Button
                  icon="mic"
                  title="Mulai bicara"
                  onPress={() => void startListening(false)}
                />
              )}
            </View>
          )}
        </Card>

        {!!error && (
          <View style={{ gap: 8 }}>
            <Text style={ui.error}>{error}</Text>
            {/bahasa indonesia|paket suara/i.test(error) && (
              <Button
                icon="settings"
                title="Buka pengaturan suara"
                variant="secondary"
                onPress={() => void openVoiceSettings().catch(showError)}
              />
            )}
          </View>
        )}

        <Field
          icon="edit"
          label="Hasil suara (bisa dikoreksi)"
          value={text}
          onChangeText={(value) => {
            setText(value);
            setPickedIds({});
            setQtyEdits({});
            setRemoved({});
          }}
          editable={!listening}
          placeholder="Contoh: sampurna mild 2 bungkus, aqua 1 botol"
          multiline
        />

        {activeIndices.length > 0 && (
          <View style={{ gap: 12 }}>
            <Text accessibilityRole="header" style={ui.heading}>
              Pratinjau item ({activeIndices.length})
            </Text>
            {activeIndices.map((index) => {
              const item = parsed[index];
              const chosen = selectedProduct(index);
              const qty = itemQty(index);
              return (
                <Card key={`${index}-${item.raw}`} style={[ui.compactCard, { gap: 8 }]}>
                  <View style={ui.between}>
                    <View style={ui.fill}>
                      <Text style={ui.label}>Ucapan: "{item.raw}"</Text>
                      <Text style={ui.heading}>{chosen ? chosen.name : item.query}</Text>
                      {chosen ? (
                        <Text style={ui.productPrice}>
                          {rupiah(chosen.price * qty)} ({rupiah(chosen.price)} / {chosen.unit})
                        </Text>
                      ) : (
                        <Text style={ui.error}>Belum cocok dengan produk aktif di katalog</Text>
                      )}
                    </View>
                    <IconButton
                      icon="trash"
                      label={`Hapus ${item.query}`}
                      onPress={() => setRemoved((prev) => ({ ...prev, [index]: true }))}
                    />
                  </View>

                  <View style={ui.row}>
                    <Button
                      title="−"
                      label={`Kurangi ${item.query}`}
                      variant="secondary"
                      disabled={qty <= 1}
                      onPress={() =>
                        setQtyEdits((prev) => ({ ...prev, [index]: Math.max(1, qty - 1) }))
                      }
                    />
                    <Text style={[ui.heading, { minWidth: 72, textAlign: 'center' }]}>
                      {qty} {chosen?.unit ?? item.unit ?? 'pcs'}
                    </Text>
                    <Button
                      title="+"
                      label={`Tambah ${item.query}`}
                      variant="secondary"
                      onPress={() => setQtyEdits((prev) => ({ ...prev, [index]: qty + 1 }))}
                    />
                  </View>

                  {item.matches.length > 0 && (
                    <View style={{ gap: 6 }}>
                      {item.matches.length > 1 && (
                        <Text style={ui.label}>Pilih produk katalog:</Text>
                      )}
                      {item.matches.map((m) => {
                        const active = chosen?.id === m.product.id;
                        return (
                          <Pressable
                            key={m.product.id}
                            accessibilityRole="button"
                            accessibilityState={{ selected: active }}
                            onPress={() =>
                              setPickedIds((prev) => ({ ...prev, [index]: m.product.id }))
                            }
                            style={({ pressed }) => [
                              ui.chip,
                              active && ui.chipActive,
                              { justifyContent: 'space-between' },
                              pressed && ui.pressed,
                            ]}
                          >
                            <Text
                              style={[
                                ui.text,
                                ui.fill,
                                active && { color: colors.primaryInk, fontWeight: '700' },
                              ]}
                            >
                              {m.product.name} ({m.product.unit})
                            </Text>
                            <Text
                              style={[
                                ui.muted,
                                active && { color: colors.primaryInk, fontWeight: '700' },
                              ]}
                            >
                              {rupiah(m.product.price)}
                            </Text>
                          </Pressable>
                        );
                      })}
                    </View>
                  )}

                  <Button
                    icon="edit"
                    title={chosen ? 'Buat sebagai produk custom' : 'Isi di Produk custom'}
                    variant="secondary"
                    onPress={() => openCustom(index)}
                  />
                </Card>
              );
            })}
          </View>
        )}

        <Button
          icon="check"
          title={
            readySelections.length
              ? `Tambahkan ke keranjang (${readySelections.length})`
              : 'Pilih atau buat produk dahulu'
          }
          disabled={listening || readySelections.length === 0}
          onPress={addMatched}
        />
      </Page>
    </Sheet>
  );
}
