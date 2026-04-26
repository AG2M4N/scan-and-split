import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { F, T } from '../tokens';

interface TopBarProps {
  title: string;
  sub?: string;
  onBack?: () => void;
  hideBack?: boolean;
  right?: React.ReactNode;
}

export function TopBar({ title, sub, onBack, hideBack, right }: TopBarProps) {
  return (
    <View style={styles.row}>
      {!hideBack && (
        <TouchableOpacity onPress={onBack} style={styles.backBtn} activeOpacity={0.7}>
          <Text style={styles.backArrow}>←</Text>
        </TouchableOpacity>
      )}
      <View style={styles.titleCol}>
        <Text style={styles.title}>{title}</Text>
        {sub ? <Text style={styles.sub}>{sub}</Text> : null}
      </View>
      {right ?? null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flexShrink: 0,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: T.line,
    backgroundColor: T.surface,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  backArrow: {
    fontSize: 18,
    color: T.ink,
  },
  titleCol: {
    flex: 1,
  },
  title: {
    fontSize: 16,
    fontFamily: F.sans600,
    color: T.ink,
    letterSpacing: -0.2,
  },
  sub: {
    fontSize: 11,
    fontFamily: F.sans400,
    color: T.ink3,
    marginTop: 1,
  },
});
