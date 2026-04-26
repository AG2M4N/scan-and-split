import React, { useState, useEffect } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet, StatusBar, Share, Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RouteProp } from '@react-navigation/native';
import { RootStackParamList, PersonSplit, Contact, BillItem, SplitRecord } from '../types';
import { TopBar } from '../components/TopBar';
import { PrimaryBtn } from '../components/PrimaryBtn';
import { Avatar } from '../components/Avatar';
import { T, F } from '../tokens';
import { getStoredCurrency, saveSplit } from '../storage';

type Props = {
  navigation: NativeStackNavigationProp<RootStackParamList, 'Summary'>;
  route: RouteProp<RootStackParamList, 'Summary'>;
};

function buildSplits(
  contacts: Contact[],
  items: BillItem[],
  tax: number,
  discountPercent: number,
): PersonSplit[] {
  const taxPerPerson = contacts.length > 0 ? tax / contacts.length : 0;
  // discount reduces each person's items proportionally
  const discountFactor = 1 - (discountPercent || 0) / 100;

  return contacts.map(contact => {
    const mine = items.filter(it => it.assignedTo.includes(contact.id));
    const rawItemsTotal = mine.reduce((s, it) => {
      const lineTotal = it.price * it.quantity;
      const share = it.assignedTo.length > 0 ? lineTotal / it.assignedTo.length : lineTotal;
      return s + share;
    }, 0);
    const itemsTotal = rawItemsTotal * discountFactor;
    return {
      contact,
      items: mine,
      itemsTotal,
      taxShare: taxPerPerson,
      total: itemsTotal + taxPerPerson,
    };
  });
}

export function SummaryScreen({ navigation, route }: Props) {
  const { billData, selectedContacts } = route.params;
  const [currency, setCurrency] = useState('$');
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    getStoredCurrency().then(c => setCurrency(c));
  }, []);

  const splits = buildSplits(
    selectedContacts,
    billData.items,
    billData.tax,
    billData.discountPercent ?? 0,
  );
  const splitsTotal = splits.reduce((s, p) => s + p.total, 0);
  const diff = Math.abs(splitsTotal - billData.total);

  async function handleSave() {
    if (saved) return;
    const record: SplitRecord = {
      id:             `split-${Date.now()}`,
      restaurantName: billData.restaurantName,
      date:           billData.date,
      total:          billData.total,
      people:         selectedContacts.length,
      currency,
      savedAt:        new Date().toISOString(),
    };
    await saveSplit(record);
    setSaved(true);
    Alert.alert('Saved!', 'This split has been saved to your history.');
  }

  async function handleShare() {
    const cur = currency;
    const disc = billData.discountPercent > 0
      ? `\nDiscount: ${billData.discountPercent}% on items`
      : '';
    const lines = splits.map(p =>
      `${p.contact.name}: ${cur}${p.total.toFixed(2)}`
    );
    const msg = [
      `${billData.restaurantName} — ${cur}${billData.total.toFixed(2)}`,
      disc,
      '',
      ...lines,
      '',
      `Split ${selectedContacts.length} ways · tax shared equally`,
    ].filter(l => l !== undefined).join('\n');
    try {
      await Share.share({ message: msg });
    } catch {
      Alert.alert('Could not share');
    }
  }

  const avgPerPerson = selectedContacts.length > 0
    ? billData.total / selectedContacts.length
    : 0;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <StatusBar barStyle="dark-content" backgroundColor={T.bg} />
      <TopBar
        title="The split"
        sub="Step 5 of 5 · ready to share"
        onBack={() => navigation.goBack()}
      />

      <ScrollView style={styles.scroll} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Hero card */}
        <View style={styles.hero}>
          <View style={styles.heroGlow} />
          <View style={styles.heroTop}>
            <View style={{ flex: 1 }}>
              <Text style={styles.heroRestaurant}>{billData.restaurantName}</Text>
              <Text style={styles.heroTotal}>{currency}{billData.total.toFixed(2)}</Text>
              <Text style={styles.heroMeta}>
                {selectedContacts.length} people · tax equal · {currency}{avgPerPerson.toFixed(2)} avg
              </Text>
              {(billData.discountPercent ?? 0) > 0 && (
                <View style={styles.discountPill}>
                  <Text style={styles.discountPillText}>
                    {billData.discountPercent}% discount applied
                  </Text>
                </View>
              )}
            </View>
            <View style={styles.heroAvatars}>
              {splits.slice(0, 4).map((p, j) => (
                <View key={p.contact.id} style={{ zIndex: 10 - j, marginLeft: j === 0 ? 0 : -8 }}>
                  <Avatar name={p.contact.name} size={28} />
                </View>
              ))}
            </View>
          </View>
        </View>

        <Text style={styles.sectionLabel}>Per person</Text>

        {splits.map((p) => (
          <View key={p.contact.id} style={styles.personCard}>
            <View style={styles.personTop}>
              <Avatar name={p.contact.name} size={40} />
              <View style={styles.personInfo}>
                <View style={styles.personNameRow}>
                  <Text style={styles.personName}>{p.contact.name}</Text>
                  {p.contact.id === 'you' && (
                    <View style={styles.hostBadge}><Text style={styles.hostBadgeText}>You</Text></View>
                  )}
                </View>
                <Text style={styles.personItems} numberOfLines={2}>
                  {p.items.length === 0
                    ? 'No items · tax only'
                    : p.items.map(it => it.name).join(' · ')}
                </Text>
              </View>
              <Text style={styles.personTotal}>{currency}{p.total.toFixed(2)}</Text>
            </View>
            <View style={styles.personBreakdown}>
              <Text style={styles.breakdownText}>items {currency}{p.itemsTotal.toFixed(2)}</Text>
              <Text style={styles.breakdownText}>+ tax {currency}{p.taxShare.toFixed(2)}</Text>
              <Text style={styles.breakdownTotal}>= {currency}{p.total.toFixed(2)}</Text>
            </View>
          </View>
        ))}

        {/* Totals check */}
        <View style={styles.checksCard}>
          <View style={styles.checksRow}>
            <View style={styles.checkIcon}><Text style={styles.checkIconText}>✓</Text></View>
            <Text style={styles.checksLabel}>
              Splits add up to {currency}{splitsTotal.toFixed(2)}
            </Text>
          </View>
          <Text style={styles.checksOff}>
            {diff < 0.02 ? `${currency}0.00 off` : `${currency}${diff.toFixed(2)} off`}
          </Text>
        </View>
      </ScrollView>

      <View style={styles.bottomBar}>
        <View style={styles.bottomBtns}>
          <PrimaryBtn ghost onPress={handleSave} disabled={saved}>
            {saved ? 'Saved ✓' : 'Save'}
          </PrimaryBtn>
          <PrimaryBtn onPress={handleShare}>
            Share split
          </PrimaryBtn>
        </View>
        <TouchableOpacity style={styles.doneLink} onPress={() => navigation.navigate('Home')}>
          <Text style={styles.doneLinkText}>Done · back to home</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe:    { flex: 1, backgroundColor: T.bg },
  scroll:  { flex: 1 },
  content: { padding: 20, paddingTop: 4, paddingBottom: 24, gap: 14 },

  hero:        { padding: 18, borderRadius: 18, backgroundColor: T.ink, overflow: 'hidden' },
  heroGlow:    { position: 'absolute', top: -40, right: -30, width: 130, height: 130, borderRadius: 65, backgroundColor: T.accent, opacity: 0.22 },
  heroTop:     { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  heroRestaurant: { fontSize: 11, letterSpacing: 1.4, textTransform: 'uppercase', opacity: 0.6, fontFamily: F.sans600, fontWeight: '600', color: '#fff' },
  heroTotal:   { fontSize: 36, fontFamily: F.mono700, fontWeight: '700', color: '#fff', letterSpacing: -1, marginTop: 8, lineHeight: 40 },
  heroMeta:    { fontSize: 12, color: 'rgba(255,255,255,0.65)', marginTop: 6 },
  heroAvatars: { flexDirection: 'row', alignItems: 'center', paddingTop: 8 },
  discountPill: { marginTop: 8, backgroundColor: 'rgba(46,139,90,0.25)', borderRadius: 20, paddingVertical: 3, paddingHorizontal: 10, alignSelf: 'flex-start' },
  discountPillText: { fontSize: 11, color: '#6DCDAA', fontFamily: F.sans600, fontWeight: '600' },

  sectionLabel: { fontSize: 11, letterSpacing: 1.6, textTransform: 'uppercase', color: T.ink3, fontFamily: F.sans700, fontWeight: '700' },

  personCard:  { padding: 14, backgroundColor: T.surface, borderRadius: 14, borderWidth: 1, borderColor: T.line },
  personTop:   { flexDirection: 'row', alignItems: 'center', gap: 12 },
  personInfo:  { flex: 1 },
  personNameRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  personName:  { fontSize: 14, fontFamily: F.sans700, fontWeight: '700', color: T.ink, letterSpacing: -0.1 },
  hostBadge:   { backgroundColor: T.surface2, paddingVertical: 2, paddingHorizontal: 6, borderRadius: 4 },
  hostBadgeText: { fontSize: 9, fontFamily: F.sans700, fontWeight: '700', color: T.ink2, letterSpacing: 0.5, textTransform: 'uppercase' },
  personItems: { fontSize: 11, color: T.ink2, marginTop: 2, lineHeight: 16 },
  personTotal: { fontSize: 18, fontFamily: F.mono700, fontWeight: '700', color: T.ink, letterSpacing: -0.3 },
  personBreakdown: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 10, paddingTop: 10, borderTopWidth: 1, borderColor: T.line, borderStyle: 'dashed' },
  breakdownText:  { fontSize: 11, fontFamily: F.mono500, color: T.ink3 },
  breakdownTotal: { fontSize: 11, fontFamily: F.mono700, fontWeight: '700', color: T.accent },

  checksCard: { padding: 10, paddingHorizontal: 14, borderRadius: 12, borderWidth: 1, borderColor: T.line, backgroundColor: T.surface2, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  checksRow:  { flexDirection: 'row', alignItems: 'center', gap: 8 },
  checkIcon:  { width: 18, height: 18, borderRadius: 9, backgroundColor: T.accent, alignItems: 'center', justifyContent: 'center' },
  checkIconText: { color: '#fff', fontSize: 10, fontFamily: F.sans700, fontWeight: '700' },
  checksLabel:   { fontSize: 12, fontFamily: F.sans600, fontWeight: '600', color: T.ink },
  checksOff:     { fontSize: 11, fontFamily: F.mono600, color: T.ink2 },

  bottomBar:  { padding: 16, paddingBottom: 24, borderTopWidth: 1, borderColor: T.line, backgroundColor: T.bg, gap: 10 },
  bottomBtns: { flexDirection: 'row', gap: 10 },
  doneLink:   { alignItems: 'center' },
  doneLinkText: { fontSize: 13, color: T.ink3, fontFamily: F.sans500 },
});
