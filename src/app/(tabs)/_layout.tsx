import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router/js-tabs';
import type { ComponentProps } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import type { ColorValue } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button, EmptyState } from '@/components/ui';
import { useSquad } from '@/state/SquadContext';
import { accentText, colors } from '@/theme';

type IconName = ComponentProps<typeof Ionicons>['name'];
type IconColor = ComponentProps<typeof Ionicons>['color'];

/** Die Standardhöhe (49) schneidet die Labels ab. */
const TAB_BAR_HEIGHT = 58;

interface TabIconProps {
  focused: boolean;
  color: ColorValue | null | undefined;
  size: number;
}

const tabIcon = (active: IconName, inactive: IconName) =>
  function TabIcon({ focused, color, size }: TabIconProps) {
    return <Ionicons name={focused ? active : inactive} color={color as IconColor} size={size} />;
  };

export default function TabsLayout() {
  const { state, actions } = useSquad();
  const insets = useSafeAreaInsets();

  if (state.status !== 'ready') {
    return (
      <View style={styles.center}>
        {state.status === 'loading' ? (
          <ActivityIndicator size="large" color={colors.purple} accessibilityLabel="Lädt" />
        ) : (
          <EmptyState
            icon="cloud-offline-outline"
            title="Laden hat nicht geklappt"
            text={(__DEV__ && state.loadError) || 'Prüf deine Verbindung und versuch es noch mal.'}
            action={<Button label="Noch mal versuchen" onPress={actions.reload} />}
          />
        )}
      </View>
    );
  }

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: accentText,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: {
          height: TAB_BAR_HEIGHT + insets.bottom,
          backgroundColor: colors.background,
          borderTopColor: colors.surface,
        },
        tabBarLabelStyle: { fontSize: 12, fontWeight: '600' },
        tabBarBadgeStyle: { backgroundColor: colors.purple, color: colors.text },
        tabBarHideOnKeyboard: true,
        sceneStyle: { backgroundColor: colors.background },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Entdecken', tabBarIcon: tabIcon('albums', 'albums-outline') }} />
      <Tabs.Screen
        name="anfragen"
        options={{
          title: 'Anfragen',
          tabBarIcon: tabIcon('people', 'people-outline'),
          tabBarBadge: state.incoming.length || undefined,
        }}
      />
      <Tabs.Screen name="chat" options={{ title: 'Chat', tabBarIcon: tabIcon('chatbubbles', 'chatbubbles-outline') }} />
      <Tabs.Screen name="profil" options={{ title: 'Profil', tabBarIcon: tabIcon('person', 'person-outline') }} />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: 'center', backgroundColor: colors.background },
});
