import React, { useState, useEffect } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, TextInput, StyleSheet,
  StatusBar, Alert, Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RouteProp } from '@react-navigation/native';
import { RootStackParamList, BillItem } from '../types';
import { TopBar } from '../components/TopBar';
import { PrimaryBtn } from '../components/PrimaryBtn';
import { T, F } from '../tokens';
import { getStoredCurrency } from '../storage';

type Props = {
  navigation: NativeStackNavigationProp<RootStackParamList, 'Review'>;
  route: RouteProp<RootStackParamList, 'Review'>;
};

export function ReviewScreen({ navigation, route }: Props) {
  const { imageUri } = route.params;
  const [billData, setBillData] = useState(route.params.billData);
  const [discountPercent, setDiscountPercent] = useState<string>('');
  const [currency, setCurrency] = useState('₹');

  useEffect(() => { getStoredCurrency().then(setCurrency); }, []);

  // ── item mutators ─────────────────────────────────────────────
  function updateField(id: string, field: 'name' | 'price' | 'quantity', raw: string) {
    setBillData(prev => ({
      ...prev,
      items: prev.items.map(it => {
        if (it.id !== id) return it;
        if (field === 'name')     return { ...it, name: raw };
        if (field === 'price')    return { ...it, price: parseFloat(raw) || 0 };
        if (field === 'quantity') return { ...it, quantity: Math.max(1, parseInt(raw) || 1) };
        return it;
      }),
    }));
  }

  function deleteItem(id: string) {
    setBillData(prev => ({ ...prev, items: prev.items.filter(it => it.id !== id) }));
  }

  function addItem() {
    const newItem: BillItem = {
      id: `item-${Date.now()}`,
      name: '',
      price: 0,
      quantity: 1,
      assignedTo: [],
      shared: false,
    };
    setBillData(prev => ({ ...prev, items: [...prev.items, newItem] }));
  }

  // ── calculations ──────────────────────────────────────────────
  const subtotal      = billData.items.reduce((s, it) => s + it.price * it.quantity, 0);
  const discPct       = Math.min(100, Math.max(0, parseFloat(discountPercent) || 0));
  const discountAmt   = (subtotal * discPct) / 100;
  const afterDiscount = subtotal - discountAmt;
  const finalTotal    = afterDiscount + billData.tax;

  // ── continue ──────────────────────────────────────────────────
  function handleContinue() {
    if (billData.items.length === 0) {
      Alert.alert('No items', 'Add at least one item before continuing.');
      return;
    }
    navigation.navigate('Contacts', {
      billData: { ...billData, subtotal, discountPercent: discPct, total: finalTotal },
      imageUri,
    });
  }

  const cur = currency;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <StatusBar barStyle="dark-content" backgroundColor={T.bg} />
      <TopBar
        title="Review the bill"
        sub="Step 2 of 5"
        onBack={() => navigation.goBack()}
        right={
          <View style={styles.aiParsedBadge}>
            <View style={styles.aiDot} />
            <Text style={styles.aiText}>AI parsed</Text>
          </View>
        }
      />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Receipt header card */}
        <View style={styles.receiptHeader}>
          <View style={styles.receiptThumb}>
            {[...Array(6)].map((_, i) => <View key={i} style={styles.receiptThumbLine} />)}
          </View>
          <View style={styles.receiptMeta}>
            <Text style={styles.receiptName}>{billData.restaurantName}</Text>
            <Text style={styles.receiptDate}>{billData.date} · {billData.items.length} items</Text>
          </View>
        </View>

        {/* Column header */}
        <View style={styles.colHeader}>
          <Text style={[styles.colHeaderText, { flex: 1 }]}>Item</Text>
          <Text style={[styles.colHeaderText, { width: 44, textAlign: 'center' }]}>Qty</Text>
          <Text style={[styles.colHeaderText, { width: 72, textAlign: 'right' }]}>Unit price</Text>
          <View style={{ width: 28 }} />
        </View>

        {/* Items list */}
        <View style={styles.itemsList}>
          {billData.items.map((it, i) => {
            const lineTotal = it.price * it.quantity;
            return (
              <View key={it.id} style={[styles.itemRow, i < billData.items.length - 1 && styles.itemRowBorder]}>
                {/* Name */}
                <View style={styles.itemNum}>
                  <Text style={styles.itemNumText}>{i + 1}</Text>
                </View>
                <TextInput
                  style={styles.itemName}
                  value={it.name}
                  onChangeText={v => updateField(it.id, 'name', v)}
                  placeholder="Item name"
                  placeholderTextColor={T.ink3}
                />
                {/* Qty */}
                <TextInput
                  style={styles.qtyInput}
                  value={it.quantity === 1 ? '' : String(it.quantity)}
                  onChangeText={v => updateField(it.id, 'quantity', v)}
                  keyboardType="number-pad"
                  placeholder="1"
                  placeholderTextColor={T.ink3}
                  maxLength={3}
                />
                {/* Unit price */}
                <View style={styles.priceWrap}>
                  <Text style={styles.curSymbol}>{cur}</Text>
                  <TextInput
                    style={styles.priceInput}
                    value={it.price === 0 ? '' : String(it.price)}
                    onChangeText={v => updateField(it.id, 'price', v)}
                    keyboardType="decimal-pad"
                    placeholder="0.00"
                    placeholderTextColor={T.ink3}
                  />
                </View>
                {/* Delete */}
                <TouchableOpacity
                  onPress={() => deleteItem(it.id)}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  style={styles.deleteBtn}
                >
                  <Text style={styles.deleteBtnText}>✕</Text>
                </TouchableOpacity>
                {/* Line total below (shown when qty > 1) */}
                {it.quantity > 1 && (
                  <View style={styles.lineTotalRow}>
                    <Text style={styles.lineTotalText}>
                      {it.quantity} × {cur}{it.price.toFixed(2)} = {cur}{lineTotal.toFixed(2)}
                    </Text>
                  </View>
                )}
              </View>
            );
          })}
          <TouchableOpacity style={styles.addRow} onPress={addItem}>
            <Text style={styles.addRowText}>＋  Add a missing item</Text>
          </TouchableOpacity>
        </View>

        {/* Totals */}
        <View style={styles.totalsCard}>
          <TotalsRow label="Subtotal" value={`${cur}${subtotal.toFixed(2)}`} />

          {/* Editable tax */}
          <View style={styles.editableRow}>
            <Text style={styles.totalsLabel}>Tax</Text>
            <View style={styles.editableValueRow}>
              <Text style={styles.curSymbolSmall}>{cur}</Text>
              <TextInput
                style={styles.taxInput}
                value={billData.tax === 0 ? '' : String(billData.tax)}
                onChangeText={v => setBillData(prev => ({ ...prev, tax: parseFloat(v) || 0 }))}
                keyboardType="decimal-pad"
                placeholder="0.00"
                placeholderTextColor={T.ink3}
              />
            </View>
          </View>

          {/* Discount */}
          <View style={styles.discountRow}>
            <View style={styles.discountLabelGroup}>
              <Text style={styles.totalsLabel}>Discount</Text>
              <View style={styles.discountInputWrap}>
                <TextInput
                  style={styles.discountInput}
                  value={discountPercent}
                  onChangeText={v => setDiscountPercent(v.replace(/[^0-9.]/g, ''))}
                  keyboardType="decimal-pad"
                  placeholder="0"
                  placeholderTextColor={T.ink3}
                  maxLength={5}
                />
                <Text style={styles.discountPct}>%</Text>
              </View>
            </View>
            {discPct > 0 && (
              <Text style={styles.discountAmt}>−{cur}{discountAmt.toFixed(2)}</Text>
            )}
          </View>
          {discPct > 0 && (
            <View style={styles.discountNote}>
              <Text style={styles.discountNoteText}>Applied to items only · tax unchanged</Text>
            </View>
          )}

          <View style={styles.totalsDivider} />
          <View style={styles.grandTotalRow}>
            <Text style={styles.grandTotalLabel}>Total</Text>
            <Text style={styles.grandTotalValue}>{cur}{finalTotal.toFixed(2)}</Text>
          </View>
        </View>
      </ScrollView>

      <View style={styles.bottomBar}>
        <PrimaryBtn onPress={handleContinue}>Looks good · add people →</PrimaryBtn>
      </View>
    </SafeAreaView>
  );
}

function TotalsRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={trStyles.row}>
      <Text style={trStyles.label}>{label}</Text>
      <Text style={trStyles.value}>{value}</Text>
    </View>
  );
}
const trStyles = StyleSheet.create({
  row:   { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 4 },
  label: { fontSize: 13, color: T.ink2, fontFamily: F.sans400 },
  value: { fontSize: 13, fontFamily: F.mono600, color: T.ink },
});

const styles = StyleSheet.create({
  safe:    { flex: 1, backgroundColor: T.bg },
  scroll:  { flex: 1 },
  content: { padding: 20, paddingTop: 4, paddingBottom: 24, gap: 14 },

  aiParsedBadge: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  aiDot:         { width: 6, height: 6, borderRadius: 3, backgroundColor: T.accent },
  aiText:        { fontSize: 12, fontFamily: F.sans600, color: T.accent },

  receiptHeader: { padding: 14, paddingHorizontal: 16, backgroundColor: T.surface, borderRadius: 14, borderWidth: 1, borderColor: T.line, flexDirection: 'row', alignItems: 'center', gap: 12 },
  receiptThumb:  { width: 40, height: 50, borderRadius: 6, backgroundColor: '#FAF6EE', borderWidth: 1, borderColor: T.line, justifyContent: 'space-evenly', padding: 6, flexShrink: 0 },
  receiptThumbLine: { height: 1, backgroundColor: T.line2 },
  receiptMeta:   { flex: 1 },
  receiptName:   { fontSize: 14, fontFamily: F.sans600, color: T.ink, letterSpacing: -0.1 },
  receiptDate:   { fontSize: 11, color: T.ink3, marginTop: 1 },

  colHeader:     { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, gap: 6 },
  colHeaderText: { fontSize: 10, letterSpacing: 1.2, textTransform: 'uppercase', color: T.ink3, fontFamily: F.sans700, fontWeight: '700' },

  itemsList:     { backgroundColor: T.surface, borderRadius: 14, borderWidth: 1, borderColor: T.line, overflow: 'hidden' },
  itemRow:       { flexWrap: 'wrap', flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 11, paddingHorizontal: 14 },
  itemRowBorder: { borderBottomWidth: 1, borderColor: T.line },
  itemNum:       { width: 22, height: 22, borderRadius: 6, backgroundColor: T.surface2, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  itemNumText:   { fontSize: 10, fontFamily: F.mono700, color: T.ink2, fontWeight: '700' },
  itemName:      { flex: 1, fontSize: 14, color: T.ink, fontFamily: F.sans500, minWidth: 80 },
  qtyInput:      { width: 38, textAlign: 'center', fontSize: 13, fontFamily: F.mono600, color: T.ink, backgroundColor: T.surface2, borderRadius: 6, paddingVertical: Platform.OS === 'android' ? 3 : 5, paddingHorizontal: 4, borderWidth: 1, borderColor: T.line },
  priceWrap:     { flexDirection: 'row', alignItems: 'center', gap: 1 },
  curSymbol:     { fontSize: 11, color: T.ink3, fontFamily: F.mono500 },
  priceInput:    { width: 62, textAlign: 'right', fontSize: 13, fontFamily: F.mono600, color: T.ink },
  deleteBtn:     { paddingLeft: 4 },
  deleteBtnText: { fontSize: 12, color: T.ink3 },
  lineTotalRow:  { width: '100%', paddingLeft: 28 },
  lineTotalText: { fontSize: 11, color: T.accent, fontFamily: F.mono500 },

  addRow:        { padding: 12, paddingHorizontal: 16, backgroundColor: T.surface2 },
  addRowText:    { fontSize: 12, fontFamily: F.sans600, color: T.ink2, fontWeight: '600' },

  totalsCard:       { padding: 16, backgroundColor: T.surface, borderRadius: 14, borderWidth: 1, borderColor: T.line },
  editableRow:      { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 4 },
  totalsLabel:      { fontSize: 13, color: T.ink2, fontFamily: F.sans400 },
  editableValueRow: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  curSymbolSmall:   { fontSize: 11, color: T.ink3, fontFamily: F.mono500 },
  taxInput:         { fontSize: 13, fontFamily: F.mono600, color: T.ink, minWidth: 52, textAlign: 'right' },

  discountRow:        { paddingVertical: 4 },
  discountLabelGroup: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  discountInputWrap:  { flexDirection: 'row', alignItems: 'center', backgroundColor: T.surface2, borderRadius: 8, paddingHorizontal: 10, paddingVertical: Platform.OS === 'android' ? 2 : 4, borderWidth: 1, borderColor: T.line },
  discountInput:      { fontSize: 13, fontFamily: F.mono600, color: T.ink, minWidth: 36, textAlign: 'center' },
  discountPct:        { fontSize: 13, color: T.ink2, fontFamily: F.mono600, marginLeft: 2 },
  discountAmt:        { textAlign: 'right', fontSize: 13, fontFamily: F.mono600, color: T.warn },
  discountNote:       { backgroundColor: T.warnSoft, borderRadius: 8, paddingVertical: 4, paddingHorizontal: 10 },
  discountNoteText:   { fontSize: 11, color: T.warn, fontFamily: F.sans500 },

  totalsDivider:   { height: 1, backgroundColor: T.line, marginVertical: 10 },
  grandTotalRow:   { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  grandTotalLabel: { fontSize: 14, fontFamily: F.sans600, color: T.ink, fontWeight: '600' },
  grandTotalValue: { fontSize: 24, fontFamily: F.mono700, color: T.ink, letterSpacing: -0.6, fontWeight: '700' },

  bottomBar: { padding: 16, paddingBottom: 24, borderTopWidth: 1, borderColor: T.line, backgroundColor: T.bg },
});
