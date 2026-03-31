/* Generated from Figma. */
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

interface ParityBadgeProps {
  score: number | null;
  skipped?: boolean;
}

export function ParityBadge({ score, skipped }: ParityBadgeProps) {
  if (score === null && skipped) {
    return (
      <View style={[styles.badge, styles.gray]}>
        <Text style={styles.text}>Parity: Skipped</Text>
      </View>
    );
  }

  if (score === null) {
    return (
      <View style={[styles.badge, styles.gray]}>
        <Text style={styles.text}>Parity: N/A</Text>
      </View>
    );
  }

  const color = score >= 90 ? styles.green : score >= 70 ? styles.yellow : styles.red;
  return (
    <View style={[styles.badge, color]}>
      <Text style={styles.text}>Parity: {score}%</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
    alignSelf: 'flex-start',
  },
  text: {
    fontSize: 12,
    fontWeight: '600',
    color: '#fff',
  },
  green: { backgroundColor: '#16a34a' },
  yellow: { backgroundColor: '#ca8a04' },
  red: { backgroundColor: '#dc2626' },
  gray: { backgroundColor: '#6b7280' },
});

export default ParityBadge;
