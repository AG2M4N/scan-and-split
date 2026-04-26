import React, { useEffect, useRef, useState } from 'react';
import {
  View, Text, Animated, StyleSheet, StatusBar, Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RouteProp } from '@react-navigation/native';
import { RootStackParamList } from '../types';
import { analyzeBillImage } from '../gemini';
import { T, F } from '../tokens';

type Props = {
  navigation: NativeStackNavigationProp<RootStackParamList, 'Processing'>;
  route: RouteProp<RootStackParamList, 'Processing'>;
};

const STAGES = [
  'Reading the receipt',
  'Recognising items',
  'Extracting prices',
  'Calculating tax split',
];

export function ProcessingScreen({ navigation, route }: Props) {
  const { imageUri } = route.params;
  const [stageIdx, setStageIdx] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const beamAnim = useRef(new Animated.Value(0)).current;

  // Scan beam loop
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(beamAnim, { toValue: 1, duration: 1400, useNativeDriver: true }),
        Animated.timing(beamAnim, { toValue: 0, duration: 0,    useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, []);

  // Elapsed timer
  useEffect(() => {
    const t = setInterval(() => setElapsed(e => e + 0.1), 100);
    return () => clearInterval(t);
  }, []);

  // Stage ticker
  useEffect(() => {
    if (stageIdx >= STAGES.length - 1) return;
    const t = setTimeout(() => setStageIdx(i => i + 1), 1200);
    return () => clearTimeout(t);
  }, [stageIdx]);

  // Call Gemini
  useEffect(() => {
    let cancelled = false;
    analyzeBillImage(imageUri)
      .then(billData => {
        if (!cancelled) {
          const finalBillData = {
            ...billData,
            restaurantName: route.params.userBillName || billData.restaurantName,
            date:            route.params.userBillDate || billData.date,
          };
          navigation.replace('Review', { billData: finalBillData, imageUri });
        }
      })
      .catch(err => {
        if (!cancelled) {
          Alert.alert(
            'Could not read receipt',
            err?.message ?? 'Please try a clearer photo.',
            [{ text: 'Go back', onPress: () => navigation.goBack() }]
          );
        }
      });
    return () => { cancelled = true; };
  }, []);

  const beamY = beamAnim.interpolate({ inputRange: [0, 1], outputRange: [-10, 210] });

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <StatusBar barStyle="light-content" backgroundColor={T.ink} />

      <View style={styles.topRow}>
        <Text style={styles.label}>Working on it…</Text>
        <Text style={styles.timer}>{elapsed.toFixed(1)} s</Text>
      </View>

      <View style={styles.center}>
        {/* Receipt card with animated scan beam */}
        <View style={styles.receiptCard}>
          <View style={styles.receiptInner}>
            <Text style={styles.receiptName}>RECEIPT</Text>
            <View style={styles.receiptDivider} />
            {[40, 65, 50, 70, 45, 60, 55].map((w, i) => (
              <View key={i} style={styles.receiptRow}>
                <View style={[styles.receiptBar, { width: `${w}%` }]} />
                <View style={[styles.receiptBar, { width: 28 }]} />
              </View>
            ))}
          </View>
          {/* scan beam */}
          <Animated.View style={[styles.scanGlow, { transform: [{ translateY: beamY }] }]} />
          <Animated.View style={[styles.scanLine, { transform: [{ translateY: beamY }] }]} />
        </View>

        <View style={styles.copy}>
          <Text style={styles.copyTitle}>{'Reading your\nreceipt with AI'}</Text>
          <Text style={styles.copySub}>
            Items, prices, tax — pulled out and ready to split in just a moment.
          </Text>
        </View>

        {/* Stage list */}
        <View style={styles.stages}>
          {STAGES.map((s, i) => {
            const done   = i < stageIdx;
            const active = i === stageIdx;
            return (
              <View key={i} style={styles.stageRow}>
                <View style={[styles.stageDot, done && styles.stageDotDone, active && styles.stageDotActive]}>
                  {done   && <Text style={styles.stageDotCheck}>✓</Text>}
                  {active && <View style={styles.stageDotPulse} />}
                </View>
                <Text style={[styles.stageText, (done || active) && styles.stageTextActive]}>
                  {s}
                </Text>
                {active && <Text style={styles.stageTiming}>{elapsed.toFixed(1)}s</Text>}
              </View>
            );
          })}
        </View>
      </View>

      <Text style={styles.footnote}>Powered by Gemini AI · your photo is not stored</Text>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe:    { flex: 1, backgroundColor: T.ink },

  topRow:  { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 24, paddingBottom: 0 },
  label:   { fontSize: 11, letterSpacing: 1.5, textTransform: 'uppercase', opacity: 0.55, fontFamily: F.sans600, color: '#fff' },
  timer:   { fontSize: 11, opacity: 0.55, fontFamily: F.mono500, color: '#fff' },

  center:  { flex: 1, paddingHorizontal: 28, alignItems: 'center', justifyContent: 'center', gap: 30 },

  receiptCard:  { width: 180, height: 230, position: 'relative', overflow: 'hidden' },
  receiptInner: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, borderRadius: 14, backgroundColor: '#FAF6EE', padding: 14, shadowColor: '#000', shadowOffset: { width: 0, height: 30 }, shadowOpacity: 0.4, shadowRadius: 40 },
  receiptName:  { fontFamily: F.mono700, fontSize: 9, color: T.ink2, textAlign: 'center' },
  receiptDivider: { height: 1, backgroundColor: T.line2, marginVertical: 8 },
  receiptRow:   { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 7 },
  receiptBar:   { height: 6, backgroundColor: T.line2, borderRadius: 2 },
  scanGlow:     { position: 'absolute', left: 0, right: 0, height: 24, backgroundColor: T.accent, opacity: 0.35 },
  scanLine:     { position: 'absolute', left: 0, right: 0, height: 2, backgroundColor: T.accent, shadowColor: T.accent, shadowOpacity: 1, shadowRadius: 8, shadowOffset: { width: 0, height: 0 } },

  copy:       { alignItems: 'center' },
  copyTitle:  { fontSize: 26, fontFamily: F.sans600, color: '#fff', letterSpacing: -0.6, lineHeight: 32, textAlign: 'center' },
  copySub:    { fontSize: 13, color: 'rgba(255,255,255,0.6)', marginTop: 10, lineHeight: 20, textAlign: 'center', maxWidth: 260 },

  stages:         { width: '100%', gap: 8 },
  stageRow:       { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 4 },
  stageDot:       { width: 18, height: 18, borderRadius: 9, backgroundColor: 'rgba(255,255,255,0.08)', alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  stageDotDone:   { backgroundColor: T.accent },
  stageDotActive: { backgroundColor: 'transparent', borderWidth: 2, borderColor: T.accent },
  stageDotCheck:  { color: '#fff', fontSize: 11, fontFamily: F.sans700 },
  stageDotPulse:  { width: 8, height: 8, borderRadius: 4, backgroundColor: T.accent },
  stageText:      { flex: 1, fontSize: 13, color: 'rgba(255,255,255,0.4)', fontFamily: F.sans500 },
  stageTextActive: { color: '#fff', fontFamily: F.sans600 },
  stageTiming:    { fontSize: 10, color: T.accent, fontFamily: F.mono500 },

  footnote: { fontSize: 11, color: 'rgba(255,255,255,0.4)', textAlign: 'center', letterSpacing: 0.4, paddingBottom: 20 },
});
