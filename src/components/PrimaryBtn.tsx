import React from 'react';
import {
  TouchableOpacity, Text, StyleSheet, ActivityIndicator, Platform,
} from 'react-native';
import { F, T } from '../tokens';

interface PrimaryBtnProps {
  children: React.ReactNode;
  onPress?: () => void;
  disabled?: boolean;
  ghost?: boolean;
  loading?: boolean;
}

export function PrimaryBtn({ children, onPress, disabled, ghost, loading }: PrimaryBtnProps) {
  const isDisabled = disabled || loading;
  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={isDisabled}
      activeOpacity={0.75}
      style={[
        styles.btn,
        ghost       ? styles.ghost    : null,
        isDisabled  ? styles.disabled : null,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={ghost ? T.ink : '#fff'} size="small" />
      ) : (
        <Text
          style={[
            styles.label,
            ghost      ? styles.ghostLabel    : null,
            isDisabled ? styles.disabledLabel : null,
          ]}
          numberOfLines={1}
          allowFontScaling={false}
        >
          {children}
        </Text>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  btn: {
    flex: 1,
    paddingVertical: 15,
    paddingHorizontal: 20,
    backgroundColor: T.ink,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    minHeight: 50,
  },
  ghost: {
    backgroundColor: T.surface,
    borderWidth: 1,
    borderColor: T.line2,
  },
  disabled: {
    backgroundColor: T.surface2,
  },
  label: {
    color: '#ffffff',
    fontFamily: F.sans600,
    fontWeight: '600',
    fontSize: 15,
    letterSpacing: 0.1,
    // Android fix: system fonts can hide text if custom font fails to load
    ...Platform.select({ android: { includeFontPadding: false } }),
  },
  ghostLabel: {
    color: T.ink,
  },
  disabledLabel: {
    color: T.ink2,
  },
});
