import React, { useState, useEffect } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, TextInput, StyleSheet, StatusBar, Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../types';
import { TopBar } from '../components/TopBar';
import { T, F } from '../tokens';
import {
  getStoredName, setStoredName,
  getStoredCurrency, setStoredCurrency,
  getStoredApiKey, setStoredApiKey,
} from '../storage';

type Props = { navigation: NativeStackNavigationProp<RootStackParamList, 'Settings'> };

const CURRENCIES = [
  { symbol: '$',   label: 'US Dollar',         code: 'USD' },
  { symbol: '€',   label: 'Euro',              code: 'EUR' },
  { symbol: '£',   label: 'British Pound',     code: 'GBP' },
  { symbol: '¥',   label: 'Japanese Yen',      code: 'JPY' },
  { symbol: '₹',   label: 'Indian Rupee',      code: 'INR' },
  { symbol: 'A$',  label: 'Australian Dollar', code: 'AUD' },
  { symbol: 'C$',  label: 'Canadian Dollar',   code: 'CAD' },
  { symbol: 'CHF', label: 'Swiss Franc',       code: 'CHF' },
  { symbol: 'kr',  label: 'Swedish Krona',     code: 'SEK' },
  { symbol: 'R',   label: 'South African Rand',code: 'ZAR' },
];

export function SettingsScreen({ navigation }: Props) {
  const [name, setName]             = useState('');
  const [currency, setCurrency]     = useState('₹');
  const [nameDraft, setNameDraft]   = useState('');
  const [nameEditing, setNameEditing] = useState(false);
  const [apiKey, setApiKey]         = useState('');
  const [apiKeyDraft, setApiKeyDraft] = useState('');
  const [apiKeyEditing, setApiKeyEditing] = useState(false);
  const [showKey, setShowKey]       = useState(false);

  useEffect(() => {
    (async () => {
      const [n, c, k] = await Promise.all([getStoredName(), getStoredCurrency(), getStoredApiKey()]);
      const saved = n ?? '';
      setName(saved);
      setNameDraft(saved);
      setCurrency(c);
      const key = k ?? '';
      setApiKey(key);
      setApiKeyDraft(key);
    })();
  }, []);

  async function saveName() {
    const trimmed = nameDraft.trim();
    if (!trimmed) { Alert.alert('Name cannot be empty'); return; }
    await setStoredName(trimmed);
    setName(trimmed);
    setNameEditing(false);
  }

  async function saveApiKey() {
    const trimmed = apiKeyDraft.trim();
    if (!trimmed) { Alert.alert('API key cannot be empty'); return; }
    await setStoredApiKey(trimmed);
    setApiKey(trimmed);
    setApiKeyEditing(false);
    setShowKey(false);
  }

  async function pickCurrency(symbol: string) {
    await setStoredCurrency(symbol);
    setCurrency(symbol);
  }

  const maskedKey = apiKey
    ? `${apiKey.slice(0, 8)}${'·'.repeat(Math.min(20, apiKey.length - 8))}${apiKey.slice(-4)}`
    : '—';

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <StatusBar barStyle="dark-content" backgroundColor={T.bg} />
      <TopBar title="Settings" onBack={() => navigation.goBack()} />

      <ScrollView style={styles.scroll} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>

        {/* Profile */}
        <Text style={styles.sectionLabel}>Profile</Text>
        <View style={styles.card}>
          <View style={styles.fieldRow}>
            <View style={styles.fieldMeta}>
              <Text style={styles.fieldRowLabel}>Your name</Text>
              {nameEditing ? (
                <TextInput
                  style={styles.fieldInput}
                  value={nameDraft}
                  onChangeText={setNameDraft}
                  autoFocus
                  returnKeyType="done"
                  onSubmitEditing={saveName}
                  placeholder="Enter your name"
                  placeholderTextColor={T.ink3}
                />
              ) : (
                <Text style={styles.fieldValue}>{name || '—'}</Text>
              )}
            </View>
            {nameEditing ? (
              <View style={styles.editBtns}>
                <TouchableOpacity style={styles.saveBtn} onPress={saveName}>
                  <Text style={styles.saveBtnText}>Save</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.cancelBtn} onPress={() => { setNameDraft(name); setNameEditing(false); }}>
                  <Text style={styles.cancelBtnText}>Cancel</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <TouchableOpacity style={styles.editBtn} onPress={() => setNameEditing(true)}>
                <Text style={styles.editBtnText}>Edit</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* API Key */}
        <Text style={[styles.sectionLabel, { marginTop: 24 }]}>Gemini API Key</Text>
        <Text style={styles.sectionSub}>Used to read your receipt photos with AI.</Text>
        <View style={styles.card}>
          <View style={styles.fieldRow}>
            <View style={styles.fieldMeta}>
              <Text style={styles.fieldRowLabel}>API key</Text>
              {apiKeyEditing ? (
                <View style={styles.apiKeyInputRow}>
                  <TextInput
                    style={[styles.fieldInput, { flex: 1 }]}
                    value={apiKeyDraft}
                    onChangeText={setApiKeyDraft}
                    autoFocus
                    returnKeyType="done"
                    onSubmitEditing={saveApiKey}
                    placeholder="AIza…"
                    placeholderTextColor={T.ink3}
                    secureTextEntry={!showKey}
                    autoCapitalize="none"
                    autoCorrect={false}
                  />
                  <TouchableOpacity onPress={() => setShowKey(v => !v)} style={styles.showKeyBtn}>
                    <Text style={styles.showKeyText}>{showKey ? 'Hide' : 'Show'}</Text>
                  </TouchableOpacity>
                </View>
              ) : (
                <Text style={styles.fieldValueMono}>{maskedKey}</Text>
              )}
            </View>
            {apiKeyEditing ? (
              <View style={styles.editBtns}>
                <TouchableOpacity style={styles.saveBtn} onPress={saveApiKey}>
                  <Text style={styles.saveBtnText}>Save</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.cancelBtn} onPress={() => { setApiKeyDraft(apiKey); setApiKeyEditing(false); setShowKey(false); }}>
                  <Text style={styles.cancelBtnText}>Cancel</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <TouchableOpacity style={styles.editBtn} onPress={() => setApiKeyEditing(true)}>
                <Text style={styles.editBtnText}>Edit</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* Currency */}
        <Text style={[styles.sectionLabel, { marginTop: 24 }]}>Currency</Text>
        <Text style={styles.sectionSub}>Default currency for new splits.</Text>
        <View style={styles.card}>
          {CURRENCIES.map((c, i) => {
            const selected = currency === c.symbol;
            return (
              <TouchableOpacity
                key={c.code}
                style={[
                  styles.currencyRow,
                  i < CURRENCIES.length - 1 && styles.currencyRowBorder,
                  selected && styles.currencyRowSel,
                ]}
                onPress={() => pickCurrency(c.symbol)}
                activeOpacity={0.75}
              >
                <View style={[styles.symbolBox, selected && styles.symbolBoxSel]}>
                  <Text style={[styles.symbolText, selected && styles.symbolTextSel]}>{c.symbol}</Text>
                </View>
                <View style={styles.currencyInfo}>
                  <Text style={[styles.currencyLabel, selected && styles.currencyLabelSel]}>{c.label}</Text>
                  <Text style={styles.currencyCode}>{c.code}</Text>
                </View>
                {selected && (
                  <View style={styles.checkDot}>
                    <Text style={styles.checkDotText}>✓</Text>
                  </View>
                )}
              </TouchableOpacity>
            );
          })}
        </View>

        {/* About */}
        <Text style={[styles.sectionLabel, { marginTop: 24 }]}>About</Text>
        <View style={styles.card}>
          <InfoRow label="App" value="Bill Split" />
          <InfoRow label="AI model" value="Gemini Flash Lite" last />
        </View>

        <Text style={styles.footnote}>
          Your bill photos are sent to Google Gemini for analysis and are not stored.{'\n'}
          Get a free API key at aistudio.google.com
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

function InfoRow({ label, value, last }: { label: string; value: string; last?: boolean }) {
  return (
    <View style={[infoSt.row, !last && infoSt.border]}>
      <Text style={infoSt.label}>{label}</Text>
      <Text style={infoSt.value}>{value}</Text>
    </View>
  );
}
const infoSt = StyleSheet.create({
  row:    { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 14, paddingHorizontal: 16 },
  border: { borderBottomWidth: 1, borderColor: T.line },
  label:  { fontSize: 14, color: T.ink2, fontFamily: F.sans400 },
  value:  { fontSize: 14, fontFamily: F.sans600, color: T.ink, fontWeight: '600' },
});

const styles = StyleSheet.create({
  safe:    { flex: 1, backgroundColor: T.bg },
  scroll:  { flex: 1 },
  content: { padding: 20, paddingTop: 8, paddingBottom: 40 },

  sectionLabel: { fontSize: 11, letterSpacing: 1.6, textTransform: 'uppercase', color: T.ink3, fontFamily: F.sans700, fontWeight: '700', marginBottom: 8 },
  sectionSub:   { fontSize: 12, color: T.ink3, marginBottom: 10, marginTop: -4 },

  card: { backgroundColor: T.surface, borderRadius: 14, borderWidth: 1, borderColor: T.line, overflow: 'hidden', marginBottom: 4 },

  fieldRow:      { flexDirection: 'row', alignItems: 'center', padding: 16, gap: 12 },
  fieldMeta:     { flex: 1 },
  fieldRowLabel: { fontSize: 11, color: T.ink3, fontFamily: F.sans500, marginBottom: 4 },
  fieldValue:    { fontSize: 16, fontFamily: F.sans600, color: T.ink, fontWeight: '600' },
  fieldValueMono: { fontSize: 13, fontFamily: F.mono500, color: T.ink2, letterSpacing: 0.5 },
  fieldInput:    { fontSize: 15, fontFamily: F.sans500, color: T.ink, borderBottomWidth: 1, borderColor: T.accent, paddingBottom: 2 },
  apiKeyInputRow:{ flexDirection: 'row', alignItems: 'center', gap: 8 },
  showKeyBtn:    { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 6, backgroundColor: T.surface2 },
  showKeyText:   { fontSize: 11, fontFamily: F.sans600, color: T.ink2 },

  editBtns:      { flexDirection: 'row', gap: 8 },
  saveBtn:       { paddingVertical: 7, paddingHorizontal: 14, backgroundColor: T.accent, borderRadius: 8 },
  saveBtnText:   { color: '#fff', fontSize: 12, fontFamily: F.sans600, fontWeight: '600' },
  cancelBtn:     { paddingVertical: 7, paddingHorizontal: 10, borderRadius: 8, borderWidth: 1, borderColor: T.line2 },
  cancelBtnText: { color: T.ink2, fontSize: 12, fontFamily: F.sans500 },
  editBtn:       { paddingVertical: 7, paddingHorizontal: 14, borderRadius: 8, borderWidth: 1, borderColor: T.line2 },
  editBtnText:   { color: T.ink2, fontSize: 12, fontFamily: F.sans600, fontWeight: '600' },

  currencyRow:       { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 13, paddingHorizontal: 16, backgroundColor: T.surface },
  currencyRowBorder: { borderBottomWidth: 1, borderColor: T.line },
  currencyRowSel:    { backgroundColor: T.accentSoft },
  symbolBox:         { width: 40, height: 40, borderRadius: 10, backgroundColor: T.surface2, alignItems: 'center', justifyContent: 'center' },
  symbolBoxSel:      { backgroundColor: T.accent },
  symbolText:        { fontSize: 15, fontFamily: F.mono700, color: T.ink, fontWeight: '700' },
  symbolTextSel:     { color: '#fff' },
  currencyInfo:      { flex: 1 },
  currencyLabel:     { fontSize: 14, fontFamily: F.sans600, color: T.ink, fontWeight: '600' },
  currencyLabelSel:  { color: T.accentInk },
  currencyCode:      { fontSize: 11, color: T.ink3, marginTop: 1 },
  checkDot:          { width: 22, height: 22, borderRadius: 11, backgroundColor: T.accent, alignItems: 'center', justifyContent: 'center' },
  checkDotText:      { color: '#fff', fontSize: 12, fontFamily: F.sans700, fontWeight: '700' },

  footnote: { fontSize: 11, color: T.ink3, textAlign: 'center', marginTop: 24, lineHeight: 18 },
});
