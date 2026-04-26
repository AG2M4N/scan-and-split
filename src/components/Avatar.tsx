import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { AVA_HUES, F, T } from '../tokens';

interface AvatarProps {
  name: string;
  size?: number;
  ring?: boolean;
}

export function Avatar({ name, size = 36, ring = false }: AvatarProps) {
  const initials = name
    .split(' ')
    .map(p => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
  const hue = AVA_HUES[name.charCodeAt(0) % AVA_HUES.length];

  return (
    <View
      style={[
        styles.base,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: hue,
          ...(ring && {
            shadowColor: T.accent,
            shadowOffset: { width: 0, height: 0 },
            shadowOpacity: 1,
            shadowRadius: 3,
            elevation: 4,
            borderWidth: 2.5,
            borderColor: T.bg,
          }),
        },
      ]}
    >
      <Text style={[styles.text, { fontSize: size * 0.36 }]}>{initials}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  text: {
    color: '#fff',
    fontFamily: F.sans700,
    letterSpacing: 0.2,
  },
});
