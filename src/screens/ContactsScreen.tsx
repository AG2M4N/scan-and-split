import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import {
  View, Text, SectionList, ScrollView, TouchableOpacity, TextInput, StyleSheet,
  StatusBar, Alert, Modal, KeyboardAvoidingView, Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Contacts from 'expo-contacts';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RouteProp } from '@react-navigation/native';
import { RootStackParamList, Contact } from '../types';
import { TopBar } from '../components/TopBar';
import { PrimaryBtn } from '../components/PrimaryBtn';
import { Avatar } from '../components/Avatar';
import { T, F } from '../tokens';
import { getSessionContacts, setSessionContacts } from '../storage';

type Props = {
  navigation: NativeStackNavigationProp<RootStackParamList, 'Contacts'>;
  route: RouteProp<RootStackParamList, 'Contacts'>;
};

type Section = { title: string; data: Contact[] };

const YOU: Contact = { id: 'you', name: 'You', hint: 'host' };

const ContactRow = React.memo(
  ({ contact, isSelected, isFirst, isLast, onPress }: {
    contact: Contact;
    isSelected: boolean;
    isFirst: boolean;
    isLast: boolean;
    onPress: () => void;
  }) => (
    <TouchableOpacity
      style={[
        styles.contactRow,
        isFirst && styles.contactRowFirst,
        isLast  && styles.contactRowLast,
        !isLast && styles.contactRowDivider,
        isSelected && styles.contactRowSel,
      ]}
      onPress={onPress}
      activeOpacity={0.8}
    >
      <Avatar name={contact.name} size={36} />
      <View style={styles.contactInfo}>
        <Text style={styles.contactName}>{contact.name}</Text>
        <Text style={styles.contactHint}>{contact.hint}</Text>
      </View>
      <View style={[styles.checkbox, isSelected && styles.checkboxSel]}>
        {isSelected && <Text style={styles.checkmark}>✓</Text>}
      </View>
    </TouchableOpacity>
  ),
  (prev, next) =>
    prev.isSelected === next.isSelected &&
    prev.contact.id === next.contact.id &&
    prev.isFirst === next.isFirst &&
    prev.isLast === next.isLast,
);

export function ContactsScreen({ navigation, route }: Props) {
  const { billData, imageUri } = route.params;
  const [allContacts, setAllContacts] = useState<Contact[]>([]);
  const [selected, setSelected] = useState<Contact[]>(() => {
    const saved = getSessionContacts();
    return saved ?? [YOU];
  });
  const [displayQuery, setDisplayQuery] = useState('');
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const searchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Guest modal state
  const [showGuestModal, setShowGuestModal] = useState(false);
  const [guestName, setGuestName] = useState('');

  useEffect(() => {
    (async () => {
      const { status } = await Contacts.requestPermissionsAsync();
      if (status === 'granted') {
        const { data } = await Contacts.getContactsAsync({
          fields: [Contacts.Fields.Name, Contacts.Fields.PhoneNumbers, Contacts.Fields.Emails],
          sort: Contacts.SortTypes.FirstName,
        });
        const mapped: Contact[] = data
          .filter(c => c.name)
          .map(c => ({
            id: c.id ?? c.name!,
            name: c.name!,
            hint: c.phoneNumbers?.[0]?.number
              ? maskPhone(c.phoneNumbers[0].number)
              : c.emails?.[0]?.email
              ? maskEmail(c.emails[0].email)
              : '—',
          }));
        setAllContacts(mapped);
      } else {
        Alert.alert('Contacts access denied', 'You can still add guests manually.');
      }
      setLoading(false);
    })();
  }, []);

  function handleSearch(text: string) {
    setDisplayQuery(text);
    if (searchTimer.current) clearTimeout(searchTimer.current);
    searchTimer.current = setTimeout(() => setQuery(text), 150);
  }

  const selectedSet = useMemo(() => new Set(selected.map(c => c.id)), [selected]);

  const sections: Section[] = useMemo(() => {
    const lower = query.toLowerCase();
    const filtered = lower
      ? allContacts.filter(c => c.name.toLowerCase().includes(lower))
      : allContacts;
    return groupByLetter(filtered);
  }, [allContacts, query]);

  const toggle = useCallback((contact: Contact) => {
    if (contact.id === 'you') return;
    setSelected(prev => {
      const next = prev.find(c => c.id === contact.id)
        ? prev.filter(c => c.id !== contact.id)
        : [...prev, contact];
      setSessionContacts(next);
      return next;
    });
  }, []);

  function openGuestModal() {
    setGuestName('');
    setShowGuestModal(true);
  }

  function confirmAddGuest() {
    const name = guestName.trim();
    if (!name) return;
    const guest: Contact = { id: `guest-${Date.now()}`, name, hint: 'guest' };
    setAllContacts(prev => [...prev, guest]);
    setSelected(prev => {
      const next = [...prev, guest];
      setSessionContacts(next);
      return next;
    });
    setShowGuestModal(false);
    setGuestName('');
  }

  function handleContinue() {
    if (selected.length < 2) {
      Alert.alert('Add at least one more person', 'Select contacts to split the bill with.');
      return;
    }
    setSessionContacts(selected);
    navigation.navigate('Assign', { billData, selectedContacts: selected });
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <StatusBar barStyle="dark-content" backgroundColor={T.bg} />
      <TopBar
        title="Who's on this bill?"
        sub={`Step 3 of 5 · ${selected.length} selected`}
        onBack={() => navigation.goBack()}
      />

      <View style={styles.searchWrap}>
        <View style={styles.searchBox}>
          <Text style={styles.searchIcon}>🔍</Text>
          <TextInput
            style={styles.searchInput}
            placeholder="Search contacts"
            placeholderTextColor={T.ink3}
            value={displayQuery}
            onChangeText={handleSearch}
          />
        </View>
      </View>

      {/* Selected chips */}
      <View style={styles.chipsSection}>
        <Text style={styles.chipsLabel}>On this bill</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsRow}>
          {selected.map(c => (
            <TouchableOpacity key={c.id} style={styles.chip} onPress={() => toggle(c)} activeOpacity={0.8}>
              <Avatar name={c.name} size={26} />
              <Text style={styles.chipName}>{c.name.split(' ')[0]}</Text>
              {c.id !== 'you' && <Text style={styles.chipX}>×</Text>}
            </TouchableOpacity>
          ))}
          <TouchableOpacity style={styles.guestChip} onPress={openGuestModal}>
            <Text style={styles.guestChipText}>＋  Guest</Text>
          </TouchableOpacity>
        </ScrollView>
      </View>

      {/* Virtualised contact list */}
      <SectionList
        style={styles.list}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        sections={sections}
        keyExtractor={item => item.id}
        initialNumToRender={20}
        maxToRenderPerBatch={30}
        windowSize={10}
        ListEmptyComponent={
          loading
            ? <Text style={styles.statusText}>Loading contacts…</Text>
            : <Text style={styles.statusText}>No contacts found</Text>
        }
        renderSectionHeader={({ section }) => (
          <Text style={styles.groupLetter}>{section.title}</Text>
        )}
        renderItem={({ item, index, section }) => (
          <ContactRow
            contact={item}
            isSelected={selectedSet.has(item.id)}
            isFirst={index === 0}
            isLast={index === section.data.length - 1}
            onPress={() => toggle(item)}
          />
        )}
        SectionSeparatorComponent={() => <View style={{ height: 8 }} />}
      />

      <View style={styles.bottomBar}>
        <PrimaryBtn onPress={handleContinue}>
          {`Continue with ${selected.length} ${selected.length === 1 ? 'person' : 'people'} →`}
        </PrimaryBtn>
      </View>

      {/* Add guest modal */}
      <Modal visible={showGuestModal} transparent animationType="slide" onRequestClose={() => setShowGuestModal(false)}>
        <KeyboardAvoidingView
          style={styles.modalOverlay}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <TouchableOpacity style={styles.modalBackdrop} activeOpacity={1} onPress={() => setShowGuestModal(false)} />
          <View style={styles.modalSheet}>
            <View style={styles.modalHandle} />
            <Text style={styles.modalTitle}>Add a guest</Text>
            <Text style={styles.modalSub}>Someone not in your contacts.</Text>
            <TextInput
              style={styles.modalInput}
              value={guestName}
              onChangeText={setGuestName}
              placeholder="Guest name"
              placeholderTextColor={T.ink3}
              autoFocus
              returnKeyType="done"
              onSubmitEditing={confirmAddGuest}
            />
            <View style={styles.modalBtns}>
              <TouchableOpacity style={styles.cancelBtn} onPress={() => setShowGuestModal(false)}>
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </TouchableOpacity>
              <View style={{ flex: 1 }}>
                <PrimaryBtn onPress={confirmAddGuest} disabled={!guestName.trim()}>
                  Add guest
                </PrimaryBtn>
              </View>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
}

function groupByLetter(contacts: Contact[]): Section[] {
  const map = new Map<string, Contact[]>();
  contacts.forEach(c => {
    const letter = c.name[0]?.toUpperCase() ?? '#';
    if (!map.has(letter)) map.set(letter, []);
    map.get(letter)!.push(c);
  });
  return Array.from(map.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([letter, data]) => ({ title: letter, data }));
}

function maskPhone(phone: string) {
  return phone.length > 6 ? `${phone.slice(0, 3)} ··· ${phone.slice(-4)}` : phone;
}
function maskEmail(email: string) {
  const [user, domain] = email.split('@');
  return `${user.slice(0, 3)}…@${domain ?? ''}`;
}

const styles = StyleSheet.create({
  safe:    { flex: 1, backgroundColor: T.bg },

  searchWrap:  { paddingHorizontal: 20, paddingBottom: 8 },
  searchBox:   { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: T.surface, borderWidth: 1, borderColor: T.line, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 11 },
  searchIcon:  { fontSize: 15 },
  searchInput: { flex: 1, fontSize: 14, color: T.ink, fontFamily: F.sans400 },

  chipsSection:  { paddingBottom: 14, flexShrink: 0 },
  chipsLabel:    { fontSize: 10, letterSpacing: 1.6, textTransform: 'uppercase', color: T.ink3, fontFamily: F.sans700, paddingHorizontal: 20, marginBottom: 8 },
  chipsRow:      { paddingHorizontal: 20, gap: 8 },
  chip:          { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 5, paddingLeft: 5, paddingRight: 10, backgroundColor: T.surface, borderWidth: 1, borderColor: T.line2, borderRadius: 999 },
  chipName:      { fontSize: 12, fontFamily: F.sans600, color: T.ink },
  chipX:         { fontSize: 14, color: T.ink3, marginLeft: 2 },
  guestChip:     { paddingVertical: 5, paddingHorizontal: 12, borderRadius: 999, borderWidth: 1, borderColor: T.line2, borderStyle: 'dashed', justifyContent: 'center' },
  guestChipText: { fontSize: 12, fontFamily: F.sans600, color: T.ink2 },

  list:        { flex: 1 },
  listContent: { paddingHorizontal: 20, paddingBottom: 12 },
  statusText:  { fontSize: 13, color: T.ink3, textAlign: 'center', marginTop: 20, fontFamily: F.sans400 },

  groupLetter: { fontSize: 11, fontFamily: F.mono700, color: T.ink3, paddingVertical: 4, paddingHorizontal: 4 },

  contactRow:        { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 11, paddingHorizontal: 14, backgroundColor: T.surface, borderLeftWidth: 1, borderRightWidth: 1, borderColor: T.line },
  contactRowFirst:   { borderTopWidth: 1, borderTopLeftRadius: 12, borderTopRightRadius: 12 },
  contactRowLast:    { borderBottomWidth: 1, borderBottomLeftRadius: 12, borderBottomRightRadius: 12 },
  contactRowDivider: { borderBottomWidth: 1, borderColor: T.line },
  contactRowSel:     { backgroundColor: T.accentSoft },
  contactInfo:       { flex: 1 },
  contactName:       { fontSize: 14, fontFamily: F.sans600, color: T.ink, letterSpacing: -0.1 },
  contactHint:       { fontSize: 11, color: T.ink3, marginTop: 1 },
  checkbox:          { width: 22, height: 22, borderRadius: 6, borderWidth: 1.5, borderColor: T.line2, alignItems: 'center', justifyContent: 'center' },
  checkboxSel:       { backgroundColor: T.accent, borderWidth: 0 },
  checkmark:         { color: '#fff', fontSize: 12, fontFamily: F.sans700 },

  bottomBar: { padding: 16, paddingBottom: 24, borderTopWidth: 1, borderColor: T.line, backgroundColor: T.bg },

  // Guest modal
  modalOverlay:  { flex: 1, justifyContent: 'flex-end' },
  modalBackdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.45)' },
  modalSheet:    { backgroundColor: T.surface, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, paddingBottom: Platform.OS === 'ios' ? 36 : 24, gap: 6 },
  modalHandle:   { width: 40, height: 4, borderRadius: 2, backgroundColor: T.line2, alignSelf: 'center', marginBottom: 14 },
  modalTitle:    { fontSize: 20, fontFamily: F.sans700, fontWeight: '700', color: T.ink, letterSpacing: -0.4 },
  modalSub:      { fontSize: 13, color: T.ink2, marginBottom: 10 },
  modalInput:    { backgroundColor: T.bg, borderRadius: 12, borderWidth: 1, borderColor: T.line, paddingVertical: 13, paddingHorizontal: 14, fontSize: 16, fontFamily: F.sans500, color: T.ink },
  modalBtns:     { flexDirection: 'row', gap: 10, marginTop: 6 },
  cancelBtn:     { paddingHorizontal: 18, borderRadius: 14, borderWidth: 1, borderColor: T.line2, alignItems: 'center', justifyContent: 'center' },
  cancelBtnText: { fontSize: 14, color: T.ink2, fontFamily: F.sans600, fontWeight: '600' },
});
