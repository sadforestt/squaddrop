import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useEffect } from 'react';
import { Modal, StyleSheet, Text, View } from 'react-native';
import Animated, { ZoomIn } from 'react-native-reanimated';

import { CopyEpicName } from './CopyEpicName';
import { Avatar, Button } from './ui';

import { playerName } from '@/domain/types';
import { successFeedback } from '@/lib/haptics';
import { useSquad } from '@/state/SquadContext';
import { accentGradient, colors } from '@/theme';

export function MatchModal() {
  const router = useRouter();
  const { state, newMatch, actions } = useSquad();
  const player = newMatch ? state.playersById[newMatch.playerId] : undefined;

  useEffect(() => {
    if (newMatch) successFeedback();
  }, [newMatch]);

  return (
    <Modal
      visible={newMatch !== null && player !== undefined}
      transparent
      animationType="fade"
      onRequestClose={actions.dismissMatch}
      statusBarTranslucent
      navigationBarTranslucent
    >
      {newMatch && player && (
        <View style={styles.backdrop}>
          <Animated.View entering={ZoomIn.duration(260)} style={styles.card} accessibilityViewIsModal>
            <LinearGradient
              colors={accentGradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.hero}
            >
              <Avatar imageKey={player.imageKey} size={112} />
              <Text style={styles.title} accessibilityRole="header">
                It’s a Match!
              </Text>
            </LinearGradient>
            <View style={styles.body}>
              <Text style={styles.text}>
                Du und {playerName(player)} seid jetzt ein Team. Füg den Epic-Namen in Fortnite als Freund hinzu oder
                schreibt euch erst mal.
              </Text>
              <CopyEpicName epicName={newMatch.epicName} />
              <Button
                label="Zum Chat"
                icon="chatbubble-ellipses"
                onPress={() => {
                  actions.dismissMatch();
                  router.push({ pathname: '/chat/[id]', params: { id: newMatch.id } });
                }}
              />
              <Button label="Später" variant="secondary" onPress={actions.dismissMatch} />
            </View>
          </Animated.View>
        </View>
      )}
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24, backgroundColor: 'rgba(2,6,23,0.8)' },
  card: { width: '100%', maxWidth: 400, borderRadius: 24, overflow: 'hidden', backgroundColor: colors.background },
  hero: { alignItems: 'center', gap: 14, paddingVertical: 28, paddingHorizontal: 20 },
  title: { color: colors.text, fontSize: 34, fontWeight: '900', fontStyle: 'italic', textAlign: 'center' },
  body: { padding: 20, gap: 12 },
  text: { color: colors.text, fontSize: 15, lineHeight: 22, textAlign: 'center', marginBottom: 4 },
});
