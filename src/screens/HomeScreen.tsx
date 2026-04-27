import React, { useState, useCallback } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet, StatusBar,
  Modal, TextInput, KeyboardAvoidingView, Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList, SplitRecord } from '../types';
import { Avatar } from '../components/Avatar';
import { T, F } from '../tokens';
import {
  getStoredName, setStoredName,
  getStoredCurrency, getSplits,
  getStoredApiKey, setStoredApiKey,
} from '../storage';

type Props = { navigation: NativeStackNavigationProp<RootStackParamList, 'Home'> };

export function HomeScreen({ navigation }: Props) {
  const [userName, setUserName]       = useState('');
  const [currency, setCurrency]       = useState('₹');
  const [recents, setRecents]         = useState<SplitRecord[]>([]);
  const [showSetupModal, setShowSetupModal] = useState(false);
  const [draftName, setDraftName]     = useState('');
  const [draftApiKey, setDraftApiKey] = useState('');
  const [showKey, setShowKey]         = useState(false);

  useFocusEffect(
    useCallback(() => {
      (async () => {
        const [name, cur, splits, apiKey] = await Promise.all([
          getStoredName(),
          getStoredCurrency(),
          getSplits(),
          getStoredApiKey(),
        ]);
        setCurrency(cur);
        setRecents(splits);
        if (!name || !apiKey) {
          if (name) setDraftName(name);
          setShowSetupModal(true);
        } else {
          setUserName(name);
        }
      })();
    }, [])
  );

  async function handleSaveSetup() {
    const name   = draftName.trim();
    const apiKey = draftApiKey.trim();
    if (!name || !apiKey) return;
    await Promise.all([setStoredName(name), setStoredApiKey(apiKey)]);
    setUserName(name);
    setDraftName('');
    setDraftApiKey('');
    setShowSetupModal(false);
  }

  const greeting = (() => {
    const h = new Date().getHours();
    if (h < 12) return 'Good morning';
    if (h < 18) return 'Good afternoon';
    return 'Good evening';
  })();

  const displayName = userName.split(' ')[0] || 'there';
  const canSubmit   = draftName.trim().length > 0 && draftApiKey.trim().length > 0;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <StatusBar barStyle="dark-content" backgroundColor={T.bg} />

      <ScrollView style={styles.scroll} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>

        {/* Header */}
        <View style={styles.headerRow}>
          <TouchableOpacity
            style={styles.settingsBtn}
            onPress={() => navigation.navigate('Settings')}
            activeOpacity={0.7}
          >
            <Text style={styles.settingsIcon}>⚙</Text>
          </TouchableOpacity>
          {userName ? <Avatar name={userName} size={34} /> : null}
        </View>

        {/* Greeting */}
        <View style={styles.greeting}>
          <Text style={styles.greetSub}>{greeting}{userName ? `, ${displayName}` : ''}</Text>
          <Text style={styles.greetTitle}>{'Split a bill in\nseconds.'}</Text>
        </View>

        {/* CTA card */}
        <View style={styles.ctaCard}>
          <View style={styles.ctaGlow} />
          <Text style={styles.ctaEyebrow}>New split</Text>
          <Text style={styles.ctaTitle}>{'Snap a receipt.\nWe do the math.'}</Text>
          <View style={styles.ctaBtns}>
            <TouchableOpacity style={styles.ctaScan} activeOpacity={0.8} onPress={() => navigation.navigate('Upload')}>
              <Text style={styles.ctaScanText}>Scan receipt</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.ctaGallery} activeOpacity={0.8} onPress={() => navigation.navigate('Upload')}>
              <Text style={styles.ctaGalleryText}>From gallery</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Recents */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionLabel}>Recent splits</Text>
        </View>

        {recents.length === 0 ? (
          <View style={styles.emptyRecents}>
            <Text style={styles.emptyText}>No splits yet.</Text>
            <Text style={styles.emptySubtext}>Your history will appear here.</Text>
          </View>
        ) : (
          recents.map((r) => (
            <TouchableOpacity
              key={r.id}
              style={styles.recentCard}
              onPress={() => navigation.navigate('SplitDetail', { record: r })}
              activeOpacity={0.8}
            >
              <View style={styles.recentIcon}>
                <Text style={styles.recentIconText}>{r.restaurantName[0]}</Text>
              </View>
              <View style={styles.recentInfo}>
                <Text style={styles.recentTitle}>{r.restaurantName}</Text>
                <Text style={styles.recentMeta}>
                  {new Date(r.savedAt).toLocaleDateString()} · {r.people} {r.people === 1 ? 'person' : 'people'}
                </Text>
              </View>
              <View style={styles.recentRight}>
                <Text style={styles.recentTotal}>{r.currency}{r.total.toFixed(2)}</Text>
                <Text style={styles.recentStatus}>settled</Text>
              </View>
            </TouchableOpacity>
          ))
        )}
      </ScrollView>

      {/* Welcome / setup modal */}
      <Modal visible={showSetupModal} transparent animationType="fade" statusBarTranslucent>
        <KeyboardAvoidingView
          style={styles.modalOverlay}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <View style={styles.setupCard}>
            <View style={styles.setupLogoRow}>
              <View style={styles.setupLogoIcon}><Text style={styles.setupLogoText}>÷</Text></View>
            </View>
            <Text style={styles.setupTitle}>Welcome to Split</Text>
            <Text style={styles.setupSub}>Set up your account to get started.</Text>

            <Text style={styles.fieldLabel}>Your name</Text>
            <TextInput
              style={styles.fieldInput}
              value={draftName}
              onChangeText={setDraftName}
              placeholder="e.g. Akshat"
              placeholderTextColor={T.ink3}
              autoFocus
              returnKeyType="next"
            />

            <Text style={[styles.fieldLabel, { marginTop: 14 }]}>Gemini API key</Text>
            <View style={styles.apiKeyRow}>
              <TextInput
                style={[styles.fieldInput, { flex: 1 }]}
                value={draftApiKey}
                onChangeText={setDraftApiKey}
                placeholder="AIza…"
                placeholderTextColor={T.ink3}
                secureTextEntry={!showKey}
                autoCapitalize="none"
                autoCorrect={false}
                returnKeyType="done"
                onSubmitEditing={handleSaveSetup}
              />
              <TouchableOpacity style={styles.showKeyBtn} onPress={() => setShowKey(v => !v)}>
                <Text style={styles.showKeyText}>{showKey ? 'Hide' : 'Show'}</Text>
              </TouchableOpacity>
            </View>
            <Text style={styles.apiKeyHint}>
              Get a free key at aistudio.google.com → Get API Key
            </Text>

            <TouchableOpacity
              style={[styles.setupBtn, !canSubmit && styles.setupBtnDisabled]}
              onPress={handleSaveSetup}
              activeOpacity={0.8}
            >
              <Text style={styles.setupBtnText}>Get started</Text>
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe:    { flex: 1, backgroundColor: T.bg },
  scroll:  { flex: 1 },
  content: { paddingBottom: 36 },

  headerRow:    { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 22, paddingBottom: 0 },
  settingsBtn:  { width: 36, height: 36, borderRadius: 18, borderWidth: 1, borderColor: T.line, backgroundColor: T.surface, alignItems: 'center', justifyContent: 'center' },
  settingsIcon: { fontSize: 17, color: T.ink2 },

  greeting:   { paddingHorizontal: 22, marginTop: 24 },
  greetSub:   { fontSize: 12, color: T.ink3, fontFamily: F.sans500 },
  greetTitle: { fontSize: 30, fontFamily: F.sans700, fontWeight: '700', color: T.ink, letterSpacing: -0.8, marginTop: 4, lineHeight: 36 },

  ctaCard:        { marginHorizontal: 22, marginTop: 20, backgroundColor: T.ink, borderRadius: 20, padding: 20, overflow: 'hidden' },
  ctaGlow:        { position: 'absolute', top: -30, right: -20, width: 140, height: 140, borderRadius: 70, backgroundColor: T.accent, opacity: 0.18 },
  ctaEyebrow:     { fontSize: 11, letterSpacing: 1.5, textTransform: 'uppercase', opacity: 0.65, fontFamily: F.sans600, fontWeight: '600', color: '#fff' },
  ctaTitle:       { fontSize: 22, fontFamily: F.sans600, fontWeight: '600', color: '#fff', marginTop: 6, letterSpacing: -0.4, lineHeight: 28 },
  ctaBtns:        { flexDirection: 'row', gap: 10, marginTop: 18 },
  ctaScan:        { paddingVertical: 10, paddingHorizontal: 18, backgroundColor: T.accent, borderRadius: 10 },
  ctaScanText:    { color: '#fff', fontSize: 13, fontFamily: F.sans600, fontWeight: '600' },
  ctaGallery:     { paddingVertical: 10, paddingHorizontal: 14, backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: 10, borderWidth: 1, borderColor: 'rgba(255,255,255,0.18)' },
  ctaGalleryText: { color: '#fff', fontSize: 13, fontFamily: F.sans500, fontWeight: '500' },

  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', paddingHorizontal: 22, marginTop: 28, marginBottom: 10 },
  sectionLabel:  { fontSize: 11, letterSpacing: 1.6, textTransform: 'uppercase', color: T.ink3, fontFamily: F.sans700, fontWeight: '700' },

  emptyRecents: { marginHorizontal: 22, padding: 24, backgroundColor: T.surface, borderRadius: 14, borderWidth: 1, borderColor: T.line, alignItems: 'center', gap: 4 },
  emptyText:    { fontSize: 14, fontFamily: F.sans600, color: T.ink2, fontWeight: '600' },
  emptySubtext: { fontSize: 12, color: T.ink3 },

  recentCard:     { marginHorizontal: 22, marginBottom: 8, padding: 14, backgroundColor: T.surface, borderRadius: 14, borderWidth: 1, borderColor: T.line, flexDirection: 'row', alignItems: 'center', gap: 12 },
  recentIcon:     { width: 40, height: 40, borderRadius: 10, backgroundColor: T.surface2, alignItems: 'center', justifyContent: 'center' },
  recentIconText: { fontSize: 16, fontFamily: F.mono700, color: T.ink2, fontWeight: '700' },
  recentInfo:     { flex: 1 },
  recentTitle:    { fontSize: 14, fontFamily: F.sans600, color: T.ink, letterSpacing: -0.1, fontWeight: '600' },
  recentMeta:     { fontSize: 11, color: T.ink3, marginTop: 2 },
  recentRight:    { alignItems: 'flex-end' },
  recentTotal:    { fontSize: 13, fontFamily: F.mono600, color: T.ink, fontWeight: '600' },
  recentStatus:   { fontSize: 10, color: T.ink3, fontFamily: F.sans600, letterSpacing: 0.8, textTransform: 'uppercase', marginTop: 2, fontWeight: '600' },

  // Setup modal
  modalOverlay:  { flex: 1, backgroundColor: 'rgba(23,21,19,0.75)', justifyContent: 'center', alignItems: 'center', padding: 20 },
  setupCard:     { backgroundColor: T.surface, borderRadius: 24, padding: 24, width: '100%', gap: 6 },
  setupLogoRow:  { alignItems: 'center', marginBottom: 6 },
  setupLogoIcon: { width: 44, height: 44, borderRadius: 12, backgroundColor: T.ink, alignItems: 'center', justifyContent: 'center' },
  setupLogoText: { color: '#fff', fontSize: 20, fontFamily: F.sans700, fontWeight: '700' },
  setupTitle:    { fontSize: 22, fontFamily: F.sans700, fontWeight: '700', color: T.ink, textAlign: 'center', letterSpacing: -0.5 },
  setupSub:      { fontSize: 13, color: T.ink2, textAlign: 'center', marginBottom: 8 },
  fieldLabel:    { fontSize: 11, letterSpacing: 1.2, textTransform: 'uppercase', color: T.ink3, fontFamily: F.sans600, fontWeight: '600', marginBottom: 5 },
  fieldInput:    { backgroundColor: T.bg, borderRadius: 12, borderWidth: 1, borderColor: T.line, paddingVertical: 13, paddingHorizontal: 14, fontSize: 15, fontFamily: F.sans500, color: T.ink },
  apiKeyRow:     { flexDirection: 'row', gap: 8, alignItems: 'center' },
  showKeyBtn:    { paddingHorizontal: 12, paddingVertical: 13, borderRadius: 12, borderWidth: 1, borderColor: T.line, backgroundColor: T.bg },
  showKeyText:   { fontSize: 12, fontFamily: F.sans600, color: T.ink2 },
  apiKeyHint:    { fontSize: 11, color: T.ink3, lineHeight: 16, marginTop: 2 },
  setupBtn:      { marginTop: 10, backgroundColor: T.ink, borderRadius: 14, paddingVertical: 15, alignItems: 'center' },
  setupBtnDisabled: { opacity: 0.35 },
  setupBtnText:  { color: '#fff', fontSize: 15, fontFamily: F.sans600, fontWeight: '600' },
});
