import React, { useState, useEffect } from 'react';
import {
  View, Text, TouchableOpacity, Image, ScrollView, StyleSheet, StatusBar,
  Alert, Modal, TextInput, KeyboardAvoidingView, Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../types';
import { TopBar } from '../components/TopBar';
import { PrimaryBtn } from '../components/PrimaryBtn';
import { T, F } from '../tokens';
import { clearSessionContacts } from '../storage';

type Props = { navigation: NativeStackNavigationProp<RootStackParamList, 'Upload'> };

const todayStr = () => {
  const d = new Date();
  return `${d.getDate()} ${d.toLocaleString('default', { month: 'short' })} ${d.getFullYear()}`;
};

export function UploadScreen({ navigation }: Props) {
  const [imageUri, setImageUri]     = useState<string | null>(null);
  const [showInfo, setShowInfo]     = useState(false);
  const [billName, setBillName]     = useState('');
  const [billDate, setBillDate]     = useState(todayStr());

  // New bill always starts fresh — clear any contacts from a previous split
  useEffect(() => { clearSessionContacts(); }, []);

  function afterPick(uri: string) {
    setImageUri(uri);
    setBillDate(todayStr());
    setBillName('');
    setShowInfo(true);
  }

  async function pickFromGallery() {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') { Alert.alert('Permission needed', 'Allow access to your photo library.'); return; }
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ImagePicker.MediaTypeOptions.Images, quality: 0.85 });
    if (!result.canceled && result.assets[0]) afterPick(result.assets[0].uri);
  }

  async function takePhoto() {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') { Alert.alert('Permission needed', 'Allow camera access.'); return; }
    const result = await ImagePicker.launchCameraAsync({ quality: 0.85 });
    if (!result.canceled && result.assets[0]) afterPick(result.assets[0].uri);
  }

  function handleAnalyse() {
    if (!imageUri) return;
    setShowInfo(false);
    navigation.navigate('Processing', {
      imageUri,
      userBillName: billName.trim() || undefined,
      userBillDate: billDate.trim() || undefined,
    });
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <StatusBar barStyle="dark-content" backgroundColor={T.bg} />
      <TopBar title="Add a receipt" sub="Step 1 of 5" onBack={() => navigation.goBack()} />

      <ScrollView style={styles.scroll} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.heading}>{'A clear photo\nworks best.'}</Text>
        <Text style={styles.body}>Lay the receipt flat. Make sure all items, tax, and total are visible.</Text>

        {/* Preview */}
        {imageUri ? (
          <View style={styles.previewWrap}>
            <Image source={{ uri: imageUri }} style={styles.previewImg} resizeMode="cover" />
            <TouchableOpacity style={styles.retakeRow} onPress={() => setImageUri(null)}>
              <Text style={styles.retakeText}>Change photo</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.placeholder}>
            {[40, 65, 50, 70, 45, 60, 55].map((w, i) => (
              <View key={i} style={styles.placeholderRow}>
                <View style={[styles.placeholderBar, { width: `${w}%` }]} />
                <View style={[styles.placeholderBar, { width: 32 }]} />
              </View>
            ))}
            <Text style={styles.placeholderHint}>No photo yet</Text>
          </View>
        )}

        {/* Picker tiles */}
        <View style={styles.tiles}>
          <TouchableOpacity style={styles.tile} onPress={takePhoto} activeOpacity={0.75}>
            <View style={styles.tileIcon}><Text style={styles.tileIconText}>📷</Text></View>
            <Text style={styles.tileLabel}>Take a photo</Text>
            <Text style={styles.tileSub}>Use camera</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.tile} onPress={pickFromGallery} activeOpacity={0.75}>
            <View style={styles.tileIcon}><Text style={styles.tileIconText}>🖼️</Text></View>
            <Text style={styles.tileLabel}>From gallery</Text>
            <Text style={styles.tileSub}>Pick existing</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* Name + date modal — appears right after photo is selected */}
      <Modal visible={showInfo} transparent animationType="slide" statusBarTranslucent>
        <KeyboardAvoidingView
          style={styles.modalOverlay}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <View style={styles.modalSheet}>
            <View style={styles.modalHandle} />
            <Text style={styles.modalTitle}>Name this bill</Text>
            <Text style={styles.modalSub}>Add a label and date so you can find it later.</Text>

            <Text style={styles.fieldLabel}>Bill name</Text>
            <TextInput
              style={styles.fieldInput}
              value={billName}
              onChangeText={setBillName}
              placeholder="e.g. Friday dinner, Office lunch…"
              placeholderTextColor={T.ink3}
              autoFocus
              returnKeyType="next"
            />

            <Text style={[styles.fieldLabel, { marginTop: 14 }]}>Date</Text>
            <TextInput
              style={styles.fieldInput}
              value={billDate}
              onChangeText={setBillDate}
              placeholder="e.g. 26 Apr 2026"
              placeholderTextColor={T.ink3}
              returnKeyType="done"
              onSubmitEditing={handleAnalyse}
            />

            <View style={styles.modalBtns}>
              <TouchableOpacity
                style={styles.skipBtn}
                onPress={() => {
                  setShowInfo(false);
                  if (imageUri) navigation.navigate('Processing', { imageUri });
                }}
              >
                <Text style={styles.skipBtnText}>Skip</Text>
              </TouchableOpacity>
              <View style={{ flex: 1 }}>
                <PrimaryBtn onPress={handleAnalyse}>Analyse receipt →</PrimaryBtn>
              </View>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe:    { flex: 1, backgroundColor: T.bg },
  scroll:  { flex: 1 },
  content: { padding: 20, paddingTop: 8, paddingBottom: 24, gap: 14 },

  heading: { fontSize: 22, fontFamily: F.sans700, fontWeight: '700', color: T.ink, letterSpacing: -0.5, lineHeight: 28 },
  body:    { fontSize: 13, color: T.ink2, lineHeight: 20 },

  previewWrap: { gap: 8 },
  previewImg:  { width: '100%', height: 300, borderRadius: 14 },
  retakeRow:   { alignSelf: 'flex-end' },
  retakeText:  { fontSize: 12, color: T.ink3, fontFamily: F.sans600, fontWeight: '600' },

  placeholder:      { height: 200, backgroundColor: '#FAF6EE', borderRadius: 14, borderWidth: 1, borderColor: T.line, alignItems: 'center', justifyContent: 'center', gap: 12, padding: 24 },
  placeholderRow:   { flexDirection: 'row', justifyContent: 'space-between', width: '100%' },
  placeholderBar:   { height: 7, backgroundColor: T.line2, borderRadius: 2 },
  placeholderHint:  { fontSize: 12, color: T.ink3, fontFamily: F.sans500, marginTop: 4 },

  tiles:      { flexDirection: 'row', gap: 10 },
  tile:       { flex: 1, padding: 14, backgroundColor: T.surface, borderWidth: 1, borderColor: T.line, borderRadius: 14, gap: 10 },
  tileIcon:   { width: 36, height: 36, borderRadius: 10, backgroundColor: T.surface2, alignItems: 'center', justifyContent: 'center' },
  tileIconText: { fontSize: 18 },
  tileLabel:  { fontSize: 13, fontFamily: F.sans600, fontWeight: '600', color: T.ink, letterSpacing: -0.1 },
  tileSub:    { fontSize: 11, color: T.ink3, marginTop: -6 },

  // Modal
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'flex-end' },
  modalSheet:   { backgroundColor: T.surface, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, paddingBottom: Platform.OS === 'ios' ? 36 : 24 },
  modalHandle:  { width: 40, height: 4, borderRadius: 2, backgroundColor: T.line2, alignSelf: 'center', marginBottom: 20 },
  modalTitle:   { fontSize: 20, fontFamily: F.sans700, fontWeight: '700', color: T.ink, letterSpacing: -0.4 },
  modalSub:     { fontSize: 13, color: T.ink2, marginTop: 4, marginBottom: 18 },
  fieldLabel:   { fontSize: 11, letterSpacing: 1.4, textTransform: 'uppercase', color: T.ink3, fontFamily: F.sans700, fontWeight: '700', marginBottom: 6 },
  fieldInput:   { backgroundColor: T.bg, borderRadius: 12, borderWidth: 1, borderColor: T.line, paddingVertical: 13, paddingHorizontal: 14, fontSize: 15, fontFamily: F.sans500, color: T.ink },
  modalBtns:    { flexDirection: 'row', gap: 10, marginTop: 20 },
  skipBtn:      { paddingHorizontal: 18, borderRadius: 14, borderWidth: 1, borderColor: T.line2, alignItems: 'center', justifyContent: 'center' },
  skipBtnText:  { fontSize: 14, color: T.ink2, fontFamily: F.sans600, fontWeight: '600' },
});
