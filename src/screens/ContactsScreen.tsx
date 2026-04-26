import React, { useState, useEffect } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, TextInput, StyleSheet, StatusBar, Alert,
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

type Props = {
  navigation: NativeStackNavigationProp<RootStackParamList, 'Contacts'>;
  route: RouteProp<RootStackParamList, 'Contacts'>;
};

const YOU: Contact = { id: 'you', name: 'You', hint: 'host' };

export function ContactsScreen({ navigation, route }: Props) {
  const { billData, imageUri } = route.params;
  const [allContacts, setAllContacts] = useState<Contact[]>([]);
  const [selected, setSelected] = useState<Contact[]>([YOU]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);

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
        Alert.alert('Contacts access denied', 'You can still add people manually.');
      }
      setLoading(false);
    })();
  }, []);

  function toggle(contact: Contact) {
    if (contact.id === 'you') return;
    setSelected(prev =>
      prev.find(c => c.id === contact.id)
        ? prev.filter(c => c.id !== contact.id)
        : [...prev, contact]
    );
  }

  function addGuest() {
    Alert.prompt('Add guest', 'Enter their name:', name => {
      if (!name?.trim()) return;
      const guest: Contact = { id: `guest-${Date.now()}`, name: name.trim(), hint: 'guest' };
      setAllContacts(prev => [...prev, guest]);
      setSelected(prev => [...prev, guest]);
    });
  }

  const filtered = allContacts.filter(c =>
    c.name.toLowerCase().includes(query.toLowerCase())
  );

  const grouped = groupByLetter(filtered);

  function handleContinue() {
    if (selected.length < 2) {
      Alert.alert('Add at least one more person', 'Select contacts to split the bill with.');
      return;
    }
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

      {/* Search */}
      <View style={styles.searchWrap}>
        <View style={styles.searchBox}>
          <Text style={styles.searchIcon}>🔍</Text>
          <TextInput
            style={styles.searchInput}
            placeholder="Search contacts"
            placeholderTextColor={T.ink3}
            value={query}
            onChangeText={setQuery}
          />
        </View>
      </View>

      {/* Selected chips */}
      <View style={styles.chipsSection}>
        <Text style={styles.chipsLabel}>On this bill</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsRow}>
          {selected.map((c, i) => (
            <TouchableOpacity
              key={c.id}
              style={styles.chip}
              onPress={() => toggle(c)}
              activeOpacity={0.8}
            >
              <Avatar name={c.name} size={26} />
              <Text style={styles.chipName}>{c.name.split(' ')[0]}</Text>
              {c.id !== 'you' && <Text style={styles.chipX}>×</Text>}
            </TouchableOpacity>
          ))}
          <TouchableOpacity style={styles.guestChip} onPress={addGuest}>
            <Text style={styles.guestChipText}>＋  Guest</Text>
          </TouchableOpacity>
        </ScrollView>
      </View>

      {/* Contact list */}
      <ScrollView style={styles.list} contentContainerStyle={styles.listContent} showsVerticalScrollIndicator={false}>
        {loading && <Text style={styles.loadingText}>Loading contacts…</Text>}
        {!loading && filtered.length === 0 && (
          <Text style={styles.emptyText}>No contacts found</Text>
        )}
        {grouped.map(group => (
          <View key={group.letter} style={styles.group}>
            <Text style={styles.groupLetter}>{group.letter}</Text>
            <View style={styles.groupCard}>
              {group.items.map((c, i) => {
                const isSel = !!selected.find(s => s.id === c.id);
                return (
                  <TouchableOpacity
                    key={c.id}
                    style={[styles.contactRow, i < group.items.length - 1 && styles.contactRowBorder, isSel && styles.contactRowSel]}
                    onPress={() => toggle(c)}
                    activeOpacity={0.8}
                  >
                    <Avatar name={c.name} size={36} />
                    <View style={styles.contactInfo}>
                      <Text style={styles.contactName}>{c.name}</Text>
                      <Text style={styles.contactHint}>{c.hint}</Text>
                    </View>
                    <View style={[styles.checkbox, isSel && styles.checkboxSel]}>
                      {isSel && <Text style={styles.checkmark}>✓</Text>}
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        ))}
      </ScrollView>

      <View style={styles.bottomBar}>
        <PrimaryBtn onPress={handleContinue}>
          {`Continue with ${selected.length} ${selected.length === 1 ? 'person' : 'people'} →`}
        </PrimaryBtn>
      </View>
    </SafeAreaView>
  );
}

function groupByLetter(contacts: Contact[]): { letter: string; items: Contact[] }[] {
  const map = new Map<string, Contact[]>();
  contacts.forEach(c => {
    const letter = c.name[0].toUpperCase();
    if (!map.has(letter)) map.set(letter, []);
    map.get(letter)!.push(c);
  });
  return Array.from(map.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([letter, items]) => ({ letter, items }));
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

  searchWrap: { paddingHorizontal: 20, paddingBottom: 8 },
  searchBox:  { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: T.surface, borderWidth: 1, borderColor: T.line, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 11 },
  searchIcon: { fontSize: 15 },
  searchInput: { flex: 1, fontSize: 14, color: T.ink, fontFamily: F.sans400 },

  chipsSection: { paddingBottom: 14, flexShrink: 0 },
  chipsLabel:   { fontSize: 10, letterSpacing: 1.6, textTransform: 'uppercase', color: T.ink3, fontFamily: F.sans700, paddingHorizontal: 20, marginBottom: 8 },
  chipsRow:     { paddingHorizontal: 20, gap: 8 },
  chip:         { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 5, paddingLeft: 5, paddingRight: 10, backgroundColor: T.surface, borderWidth: 1, borderColor: T.line2, borderRadius: 999 },
  chipName:     { fontSize: 12, fontFamily: F.sans600, color: T.ink },
  chipX:        { fontSize: 14, color: T.ink3, marginLeft: 2 },
  guestChip:    { paddingVertical: 5, paddingHorizontal: 12, borderRadius: 999, borderWidth: 1, borderColor: T.line2, borderStyle: 'dashed', justifyContent: 'center' },
  guestChipText: { fontSize: 12, fontFamily: F.sans600, color: T.ink2 },

  list:        { flex: 1 },
  listContent: { paddingHorizontal: 20, paddingBottom: 12 },
  loadingText: { fontSize: 13, color: T.ink3, textAlign: 'center', marginTop: 20, fontFamily: F.sans400 },
  emptyText:   { fontSize: 13, color: T.ink3, textAlign: 'center', marginTop: 20, fontFamily: F.sans400 },

  group:       { marginBottom: 6 },
  groupLetter: { fontSize: 11, fontFamily: F.mono700, color: T.ink3, paddingVertical: 4, paddingHorizontal: 4 },
  groupCard:   { backgroundColor: T.surface, borderWidth: 1, borderColor: T.line, borderRadius: 12, overflow: 'hidden' },

  contactRow:       { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 11, paddingHorizontal: 14, backgroundColor: T.surface },
  contactRowBorder: { borderBottomWidth: 1, borderColor: T.line },
  contactRowSel:    { backgroundColor: T.accentSoft },
  contactInfo:      { flex: 1 },
  contactName:      { fontSize: 14, fontFamily: F.sans600, color: T.ink, letterSpacing: -0.1 },
  contactHint:      { fontSize: 11, color: T.ink3, marginTop: 1 },
  checkbox:         { width: 22, height: 22, borderRadius: 6, borderWidth: 1.5, borderColor: T.line2, alignItems: 'center', justifyContent: 'center' },
  checkboxSel:      { backgroundColor: T.accent, borderWidth: 0 },
  checkmark:        { color: '#fff', fontSize: 12, fontFamily: F.sans700 },

  bottomBar: { padding: 16, paddingBottom: 24, borderTopWidth: 1, borderColor: T.line, backgroundColor: T.bg },
});
