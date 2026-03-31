import React from 'react';
import { ScrollView, View, Text } from 'uniwind/components';
import { Button } from '@ds/components/Button';

const IconStub = ({ size, color }: { size: number; color: string }) => (
  <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: color }} />
);

const appearances = ['primary', 'brand-primary', 'secondary', 'ghost', 'destructive', 'destructive-ghost'] as const;
const sizes = ['large', 'default', 'small'] as const;

export default function HomeScreen() {
  return (
    <ScrollView className="flex-1 bg-base-bg-1 p-4" contentContainerClassName="gap-6 pb-20">
      <Text className="text-[24px] font-bold text-base-content-default mt-16">Button Preview</Text>

      {appearances.map((appearance) => (
        <View key={appearance} className="gap-3">
          <Text className="text-[12px] font-bold uppercase tracking-widest text-base-content-muted">
            {appearance}
          </Text>
          <View className="flex-row gap-3 items-center flex-wrap">
            {sizes.map((size) => (
              <Button
                key={`${appearance}-${size}`}
                appearance={appearance}
                size={size}
                label="{Label}"
                iconLeft={IconStub}
                iconRight={IconStub}
              />
            ))}
          </View>
        </View>
      ))}

      <View className="gap-3">
        <Text className="text-[12px] font-bold uppercase tracking-widest text-base-content-muted">
          Disabled
        </Text>
        <View className="flex-row gap-3 items-center">
          <Button appearance="primary" label="Disabled" disabled />
          <Button appearance="secondary" label="Disabled" disabled />
          <Button appearance="destructive" label="Disabled" disabled />
        </View>
      </View>
    </ScrollView>
  );
}
