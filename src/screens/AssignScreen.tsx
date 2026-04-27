import React, { useState, useEffect } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, Modal, StyleSheet, StatusBar,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RouteProp } from '@react-navigation/native';
import { RootStackParamList, BillItem, Contact } from '../types';
import { TopBar } from '../components/TopBar';
import { PrimaryBtn } from '../components/PrimaryBtn';
import { Avatar } from '../components/Avatar';
import { T, F } from '../tokens';
import { getStoredCurrency } from '../storage';

type Props = {
  navigation: NativeStackNavigationProp<RootStackParamList, 'Assign'>;
  route: RouteProp<RootStackParamList, 'Assign'>;
};

export function AssignScreen({ navigation, route }: Props) {
  const { selectedContacts } = route.params;
  const [items, setItems] = useState<BillItem[]>(route.params.billData.items);
  const [modalItem, setModalItem] = useState<BillItem | null>(null);
  const [focusPerson, setFocusPerson] = useState<string | null>(null);
  const [currency, setCurrency] = useState('₹');

  useEffect(() => { getStoredCurrency().then(setCurrency); }, []);

  const billData = route.params.billData;

  function toggleAssign(itemId: string, contactId: string) {
    setItems(prev => prev.map(it => {
      if (it.id !== itemId) return it;
      const already = it.assignedTo.includes(contactId);
      return {
        ...it,
        assignedTo: already
          ? it.assignedTo.filter(id => id !== contactId)
          : [...it.assignedTo, contactId],
      };
    }));
  }

  function assignAll(itemId: string) {
    setItems(prev => prev.map(it =>
      it.id === itemId
        ? { ...it, assignedTo: selectedContacts.map(c => c.id) }
        : it
    ));
  }

  const unassigned = items.filter(it => it.assignedTo.length === 0);
  const assigned   = items.filter(it => it.assignedTo.length > 0);

  function splitEqually() {
    const allIds = selectedContacts.map(c => c.id);
    setItems(prev => prev.map(it => ({ ...it, assignedTo: allIds })));
  }

  function handleContinue() {
    navigation.navigate('Summary', {
      billData: { ...billData, items },
      selectedContacts,
      editingRecordId: route.params.editingRecordId,
    });
  }

  const displayedItems = focusPerson
    ? items.filter(it => it.assignedTo.includes(focusPerson))
    : items;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <StatusBar barStyle="dark-content" backgroundColor={T.bg} />
      <TopBar
        title="Who ordered what?"
        sub="Step 4 of 5 · tap items to assign"
        onBack={() => navigation.goBack()}
      />

      {/* People rail */}
      <View style={styles.railWrap}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.rail}>
          {selectedContacts.map((c, i) => {
            const isFocus = focusPerson === c.id;
            return (
              <TouchableOpacity
                key={c.id}
                style={styles.railPerson}
                onPress={() => setFocusPerson(isFocus ? null : c.id)}
                activeOpacity={0.8}
              >
                <Avatar name={c.name} size={44} ring={isFocus} />
                <Text style={[styles.railName, isFocus && styles.railNameFocus]}>
                  {c.name.split(' ')[0]}
                </Text>
              </TouchableOpacity>
            );
          })}
          <TouchableOpacity
            style={styles.railPerson}
            onPress={() => setFocusPerson(null)}
            activeOpacity={0.8}
          >
            <View style={[styles.allDot, !focusPerson && styles.allDotActive]}>
              <Text style={styles.allDotText}>All</Text>
            </View>
            <Text style={[styles.railName, !focusPerson && styles.railNameFocus]}>All</Text>
          </TouchableOpacity>
        </ScrollView>
      </View>

      {/* Items */}
      <ScrollView style={styles.list} contentContainerStyle={styles.listContent} showsVerticalScrollIndicator={false}>
        {focusPerson && displayedItems.length === 0 && (
          <View style={styles.emptyFocus}>
            <Text style={styles.emptyFocusText}>No items assigned yet</Text>
            <Text style={styles.emptyFocusSub}>Tap an item below and select this person</Text>
          </View>
        )}
        {(focusPerson ? items : items).map(it => {
          const isUnassigned = it.assignedTo.length === 0;
          const assignedContacts = selectedContacts.filter(c => it.assignedTo.includes(c.id));
          const isFocused = focusPerson ? it.assignedTo.includes(focusPerson) : false;
          return (
            <TouchableOpacity
              key={it.id}
              style={[
                styles.itemCard,
                isUnassigned && styles.itemCardWarn,
                (focusPerson !== null && isFocused) ? styles.itemCardFocus : null,
              ]}
              onPress={() => setModalItem(it)}
              activeOpacity={0.8}
            >
              <View style={styles.itemLeft}>
                <View style={styles.itemNameRow}>
                  <Text style={styles.itemName}>{it.name}</Text>
                  {it.shared && (
                    <View style={styles.sharedBadge}><Text style={styles.sharedBadgeText}>Shared</Text></View>
                  )}
                </View>
                <Text style={styles.itemPrice}>
                  {currency}{(it.price * it.quantity).toFixed(2)}
                  {it.quantity > 1 ? ` (×${it.quantity})` : ''}
                </Text>
              </View>
              <View style={styles.itemRight}>
                {isUnassigned ? (
                  <Text style={styles.unassignedLabel}>Unassigned</Text>
                ) : (
                  <View style={styles.avatarStack}>
                    {assignedContacts.slice(0, 4).map((c, j) => (
                      <View key={c.id} style={[styles.stackItem, { zIndex: 10 - j, marginLeft: j === 0 ? 0 : -8 }]}>
                        <Avatar name={c.name} size={26} />
                      </View>
                    ))}
                    {assignedContacts.length > 4 && (
                      <View style={styles.moreCount}>
                        <Text style={styles.moreCountText}>+{assignedContacts.length - 4}</Text>
                      </View>
                    )}
                  </View>
                )}
                <Text style={styles.chevron}>›</Text>
              </View>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* Tax footer */}
      <View style={styles.taxFooter}>
        <View style={styles.taxCard}>
          <View style={styles.taxIcon}><Text style={styles.taxIconText}>÷</Text></View>
          <View style={styles.taxInfo}>
            <Text style={styles.taxTitle}>
              Tax split equally · {selectedContacts.length} ways
            </Text>
            <Text style={styles.taxSub}>
              {currency}{billData.tax.toFixed(2)} ÷ {selectedContacts.length} = {currency}{(billData.tax / selectedContacts.length).toFixed(2)} per person
            </Text>
          </View>
          <Text style={styles.taxEdit}>Auto</Text>
        </View>
      </View>

      <View style={styles.bottomBar}>
        <View style={styles.bottomStatus}>
          {unassigned.length > 0 ? (
            <Text style={styles.warnText}>{unassigned.length} item{unassigned.length > 1 ? 's' : ''} unassigned</Text>
          ) : (
            <Text style={styles.okText}>All items assigned ✓</Text>
          )}
          <Text style={styles.progressText}>{assigned.length} of {items.length} done</Text>
        </View>
        <View style={styles.bottomBtns}>
          <TouchableOpacity style={styles.equallyBtn} onPress={splitEqually} activeOpacity={0.75}>
            <Text style={styles.equallyBtnText}>Split equally</Text>
          </TouchableOpacity>
          <View style={{ flex: 1 }}>
            <PrimaryBtn onPress={handleContinue}>See the split →</PrimaryBtn>
          </View>
        </View>
      </View>

      {/* Assignment modal */}
      <Modal visible={!!modalItem} transparent animationType="slide" onRequestClose={() => setModalItem(null)}>
        <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPress={() => setModalItem(null)}>
          <TouchableOpacity style={styles.modalSheet} activeOpacity={1}>
            <View style={styles.modalHandle} />
            <Text style={styles.modalTitle}>{modalItem?.name}</Text>
            <Text style={styles.modalPrice}>
              {currency}{((modalItem?.price ?? 0) * (modalItem?.quantity ?? 1)).toFixed(2)}
              {(modalItem?.quantity ?? 1) > 1 ? ` (${modalItem?.quantity} × ${currency}${modalItem?.price.toFixed(2)})` : ''}
            </Text>
            <Text style={styles.modalSub}>Tap to assign / unassign</Text>
            <View style={styles.modalList}>
              {selectedContacts.map(c => {
                const isAssigned = modalItem?.assignedTo.includes(c.id) ?? false;
                return (
                  <TouchableOpacity
                    key={c.id}
                    style={[styles.modalRow, isAssigned && styles.modalRowSel]}
                    onPress={() => {
                      if (modalItem) {
                        toggleAssign(modalItem.id, c.id);
                        setModalItem(prev => {
                          if (!prev) return null;
                          const already = prev.assignedTo.includes(c.id);
                          return {
                            ...prev,
                            assignedTo: already
                              ? prev.assignedTo.filter(id => id !== c.id)
                              : [...prev.assignedTo, c.id],
                          };
                        });
                      }
                    }}
                  >
                    <Avatar name={c.name} size={36} />
                    <Text style={styles.modalRowName}>{c.name}</Text>
                    <View style={[styles.modalCheck, isAssigned && styles.modalCheckSel]}>
                      {isAssigned && <Text style={styles.modalCheckMark}>✓</Text>}
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
            <View style={styles.modalBtns}>
              <TouchableOpacity
                style={styles.modalAssignAll}
                onPress={() => {
                  if (modalItem) {
                    assignAll(modalItem.id);
                    setModalItem(prev => prev ? { ...prev, assignedTo: selectedContacts.map(c => c.id) } : null);
                  }
                }}
              >
                <Text style={styles.modalAssignAllText}>Assign to everyone</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.modalDone} onPress={() => setModalItem(null)}>
                <Text style={styles.modalDoneText}>Done</Text>
              </TouchableOpacity>
            </View>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: T.bg },

  railWrap:   { paddingBottom: 14, flexShrink: 0 },
  rail:       { paddingHorizontal: 20, gap: 14 },
  railPerson: { alignItems: 'center', gap: 6, width: 56 },
  railName:   { fontSize: 11, color: T.ink2, fontFamily: F.sans500, textAlign: 'center' },
  railNameFocus: { color: T.ink, fontFamily: F.sans700 },
  allDot:     { width: 44, height: 44, borderRadius: 22, borderWidth: 1.5, borderColor: T.line2, borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center' },
  allDotActive: { borderColor: T.accent, borderStyle: 'solid', backgroundColor: T.accentSoft },
  allDotText: { fontSize: 10, fontFamily: F.sans600, color: T.ink3 },

  list:        { flex: 1 },
  listContent: { paddingHorizontal: 20, paddingBottom: 8, gap: 8 },

  emptyFocus:    { paddingVertical: 16, alignItems: 'center', gap: 4 },
  emptyFocusText: { fontSize: 13, color: T.ink2, fontFamily: F.sans600 },
  emptyFocusSub:  { fontSize: 11, color: T.ink3, fontFamily: F.sans400 },

  itemCard:      { padding: 12, paddingHorizontal: 14, backgroundColor: T.surface, borderRadius: 14, borderWidth: 1, borderColor: T.line, flexDirection: 'row', alignItems: 'center' },
  itemCardWarn:  { borderColor: T.warn },
  itemCardFocus: { borderColor: T.accent, backgroundColor: T.accentSoft },
  itemLeft:      { flex: 1 },
  itemNameRow:   { flexDirection: 'row', alignItems: 'center', gap: 8 },
  itemName:      { fontSize: 14, fontFamily: F.sans600, color: T.ink, letterSpacing: -0.1 },
  sharedBadge:   { backgroundColor: T.accentSoft, paddingVertical: 2, paddingHorizontal: 6, borderRadius: 4 },
  sharedBadgeText: { fontSize: 9, color: T.accent, fontFamily: F.sans700, letterSpacing: 0.5, textTransform: 'uppercase' },
  itemPrice:     { fontSize: 12, fontFamily: F.mono600, color: T.ink2, marginTop: 3 },
  itemRight:     { flexDirection: 'row', alignItems: 'center', gap: 6 },
  unassignedLabel: { fontSize: 11, color: T.warn, fontFamily: F.sans700, letterSpacing: 0.5, textTransform: 'uppercase' },
  avatarStack:   { flexDirection: 'row', alignItems: 'center' },
  stackItem:     {},
  moreCount:     { width: 26, height: 26, borderRadius: 13, backgroundColor: T.surface2, alignItems: 'center', justifyContent: 'center', marginLeft: -8 },
  moreCountText: { fontSize: 9, fontFamily: F.sans700, color: T.ink2 },
  chevron:       { fontSize: 16, color: T.ink3, marginLeft: 4 },

  taxFooter: { paddingHorizontal: 20, paddingVertical: 12, flexShrink: 0 },
  taxCard:   { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 10, paddingHorizontal: 14, borderRadius: 12, borderWidth: 1, borderColor: T.accent, borderStyle: 'dashed', backgroundColor: T.accentSoft },
  taxIcon:   { width: 30, height: 30, borderRadius: 8, backgroundColor: T.accent, alignItems: 'center', justifyContent: 'center' },
  taxIconText: { color: '#fff', fontFamily: F.mono700, fontSize: 11 },
  taxInfo:   { flex: 1 },
  taxTitle:  { fontSize: 12, fontFamily: F.sans700, color: T.accentInk },
  taxSub:    { fontSize: 11, color: T.ink2, marginTop: 1 },
  taxEdit:   { fontSize: 11, color: T.accent, fontFamily: F.sans700 },

  bottomBar:    { padding: 16, paddingBottom: 24, borderTopWidth: 1, borderColor: T.line, backgroundColor: T.bg, gap: 8 },
  bottomStatus: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 4 },
  bottomBtns:   { flexDirection: 'row', gap: 10 },
  equallyBtn:   { paddingHorizontal: 16, borderRadius: 14, borderWidth: 1, borderColor: T.line2, alignItems: 'center', justifyContent: 'center' },
  equallyBtnText: { fontSize: 13, fontFamily: F.sans600, color: T.ink2 },
  warnText:     { fontSize: 11, color: T.warn, fontFamily: F.sans700, letterSpacing: 0.4, textTransform: 'uppercase' },
  okText:       { fontSize: 11, color: T.accent, fontFamily: F.sans700, letterSpacing: 0.4 },
  progressText: { fontSize: 12, color: T.ink2, fontFamily: F.sans600 },

  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'flex-end' },
  modalSheet:   { backgroundColor: T.surface, borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingHorizontal: 20, paddingBottom: 34, paddingTop: 16 },
  modalHandle:  { width: 40, height: 4, borderRadius: 2, backgroundColor: T.line2, alignSelf: 'center', marginBottom: 18 },
  modalTitle:   { fontSize: 18, fontFamily: F.sans700, color: T.ink, letterSpacing: -0.3 },
  modalPrice:   { fontSize: 13, fontFamily: F.mono600, color: T.ink2, marginTop: 2 },
  modalSub:     { fontSize: 11, color: T.ink3, marginTop: 4, marginBottom: 14 },
  modalList:    { gap: 6 },
  modalRow:     { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 12, borderWidth: 1, borderColor: T.line, backgroundColor: T.surface },
  modalRowSel:  { backgroundColor: T.accentSoft, borderColor: T.accent },
  modalRowName: { flex: 1, fontSize: 14, fontFamily: F.sans600, color: T.ink },
  modalCheck:   { width: 22, height: 22, borderRadius: 6, borderWidth: 1.5, borderColor: T.line2, alignItems: 'center', justifyContent: 'center' },
  modalCheckSel: { backgroundColor: T.accent, borderWidth: 0 },
  modalCheckMark: { color: '#fff', fontSize: 12, fontFamily: F.sans700 },
  modalBtns:    { flexDirection: 'row', gap: 10, marginTop: 16 },
  modalAssignAll: { flex: 1, paddingVertical: 12, borderRadius: 12, borderWidth: 1, borderColor: T.line2, alignItems: 'center' },
  modalAssignAllText: { fontSize: 13, fontFamily: F.sans600, color: T.ink2 },
  modalDone:    { flex: 1, paddingVertical: 12, borderRadius: 12, backgroundColor: T.ink, alignItems: 'center' },
  modalDoneText: { fontSize: 13, fontFamily: F.sans600, color: '#fff' },
});
