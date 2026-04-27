import React from 'react';
import { View, Text, ScrollView, StyleSheet, StatusBar, Share, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RouteProp } from '@react-navigation/native';
import { RootStackParamList, SplitPersonDetail } from '../types';
import { TopBar } from '../components/TopBar';
import { PrimaryBtn } from '../components/PrimaryBtn';
import { Avatar } from '../components/Avatar';
import { T, F } from '../tokens';

type Props = {
  navigation: NativeStackNavigationProp<RootStackParamList, 'SplitDetail'>;
  route: RouteProp<RootStackParamList, 'SplitDetail'>;
};

export function SplitDetailScreen({ navigation, route }: Props) {
  const { record } = route.params;
  const cur = record.currency;
  const splitsTotal = record.details.reduce((s, p) => s + p.total, 0);
  const canEdit = !!(record.billData && record.contacts);

  function handleEdit() {
    if (!record.billData || !record.contacts) return;
    navigation.navigate('Assign', {
      billData: record.billData,
      selectedContacts: record.contacts,
      editingRecordId: record.id,
    });
  }

  async function handleShare() {
    const lines = record.details.map(p => `${p.name}: ${cur}${p.total.toFixed(2)}`);
    const msg = [
      `${record.restaurantName} — ${cur}${record.total.toFixed(2)}`,
      record.discountPercent > 0 ? `Discount: ${record.discountPercent}% on items` : '',
      '',
      ...lines,
      '',
      `Split ${record.people} ways · tax shared equally`,
    ].filter(l => l !== '').join('\n');
    try {
      await Share.share({ message: msg });
    } catch {
      Alert.alert('Could not share');
    }
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <StatusBar barStyle="dark-content" backgroundColor={T.bg} />
      <TopBar
        title={record.restaurantName}
        sub={record.date}
        onBack={() => navigation.goBack()}
      />

      <ScrollView style={styles.scroll} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Summary hero */}
        <View style={styles.hero}>
          <View style={styles.heroGlow} />
          <Text style={styles.heroLabel}>Total bill</Text>
          <Text style={styles.heroTotal}>{cur}{record.total.toFixed(2)}</Text>
          <Text style={styles.heroMeta}>
            {record.people} {record.people === 1 ? 'person' : 'people'}
            {(record.discountPercent ?? 0) > 0 ? ` · ${record.discountPercent}% discount` : ''}
            {' · '}{new Date(record.savedAt).toLocaleDateString()}
          </Text>
        </View>

        <Text style={styles.sectionLabel}>Per person</Text>

        {record.details.map((p: SplitPersonDetail, i: number) => (
          <View key={i} style={styles.personCard}>
            <View style={styles.personTop}>
              <Avatar name={p.name} size={40} />
              <View style={styles.personInfo}>
                <Text style={styles.personName}>{p.name}</Text>
                <Text style={styles.personItems} numberOfLines={2}>
                  {p.items.length === 0 ? 'No items · tax only' : p.items.join(' · ')}
                </Text>
              </View>
              <Text style={styles.personTotal}>{cur}{p.total.toFixed(2)}</Text>
            </View>
            <View style={styles.personBreakdown}>
              <Text style={styles.breakdownText}>items {cur}{p.itemsTotal.toFixed(2)}</Text>
              <Text style={styles.breakdownText}>+ tax {cur}{p.taxShare.toFixed(2)}</Text>
              <Text style={styles.breakdownTotal}>= {cur}{p.total.toFixed(2)}</Text>
            </View>
          </View>
        ))}

        {/* Totals check */}
        <View style={styles.checksCard}>
          <View style={styles.checksRow}>
            <View style={styles.checkIcon}><Text style={styles.checkIconText}>✓</Text></View>
            <Text style={styles.checksLabel}>
              Total collected: {cur}{splitsTotal.toFixed(2)}
            </Text>
          </View>
          <Text style={styles.checksOff}>
            {Math.abs(splitsTotal - record.total) < 0.02
              ? `${cur}0.00 off`
              : `${cur}${Math.abs(splitsTotal - record.total).toFixed(2)} off`}
          </Text>
        </View>
      </ScrollView>

      <View style={styles.bottomBar}>
        <PrimaryBtn ghost onPress={handleShare}>Share split</PrimaryBtn>
        {canEdit && (
          <PrimaryBtn onPress={handleEdit}>Edit</PrimaryBtn>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe:    { flex: 1, backgroundColor: T.bg },
  scroll:  { flex: 1 },
  content: { padding: 20, paddingTop: 4, paddingBottom: 32, gap: 14 },

  hero:        { padding: 18, borderRadius: 18, backgroundColor: T.ink, overflow: 'hidden' },
  heroGlow:    { position: 'absolute', top: -40, right: -30, width: 130, height: 130, borderRadius: 65, backgroundColor: T.accent, opacity: 0.22 },
  heroLabel:   { fontSize: 11, letterSpacing: 1.4, textTransform: 'uppercase', opacity: 0.6, fontFamily: F.sans600, color: '#fff' },
  heroTotal:   { fontSize: 36, fontFamily: F.mono700, fontWeight: '700', color: '#fff', letterSpacing: -1, marginTop: 8, lineHeight: 40 },
  heroMeta:    { fontSize: 12, color: 'rgba(255,255,255,0.65)', marginTop: 6 },

  sectionLabel: { fontSize: 11, letterSpacing: 1.6, textTransform: 'uppercase', color: T.ink3, fontFamily: F.sans700, fontWeight: '700' },

  personCard:      { padding: 14, backgroundColor: T.surface, borderRadius: 14, borderWidth: 1, borderColor: T.line },
  personTop:       { flexDirection: 'row', alignItems: 'center', gap: 12 },
  personInfo:      { flex: 1 },
  personName:      { fontSize: 14, fontFamily: F.sans700, fontWeight: '700', color: T.ink, letterSpacing: -0.1 },
  personItems:     { fontSize: 11, color: T.ink2, marginTop: 2, lineHeight: 16 },
  personTotal:     { fontSize: 18, fontFamily: F.mono700, fontWeight: '700', color: T.ink, letterSpacing: -0.3 },
  personBreakdown: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 10, paddingTop: 10, borderTopWidth: 1, borderColor: T.line, borderStyle: 'dashed' },
  breakdownText:   { fontSize: 11, fontFamily: F.mono500, color: T.ink3 },
  breakdownTotal:  { fontSize: 11, fontFamily: F.mono700, fontWeight: '700', color: T.accent },

  checksCard:    { padding: 10, paddingHorizontal: 14, borderRadius: 12, borderWidth: 1, borderColor: T.line, backgroundColor: T.surface2, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  checksRow:     { flexDirection: 'row', alignItems: 'center', gap: 8 },
  checkIcon:     { width: 18, height: 18, borderRadius: 9, backgroundColor: T.accent, alignItems: 'center', justifyContent: 'center' },
  checkIconText: { color: '#fff', fontSize: 10, fontFamily: F.sans700, fontWeight: '700' },
  checksLabel:   { fontSize: 12, fontFamily: F.sans600, fontWeight: '600', color: T.ink },
  checksOff:     { fontSize: 11, fontFamily: F.mono600, color: T.ink2 },

  bottomBar: { flexDirection: 'row', gap: 10, padding: 16, paddingBottom: 24, borderTopWidth: 1, borderColor: T.line, backgroundColor: T.bg },
});
