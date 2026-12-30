import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { BottomSheet, SheetHeader } from './BottomSheet';
import { PlayerRow } from './PlayerRow';
import { Button, SingleChoice } from './ui';

import { playerName, REPORT_REASONS } from '@/domain/types';
import type { Player, ReportReason } from '@/domain/types';
import { useSquad } from '@/state/SquadContext';
import { colors } from '@/theme';

interface Props {
  visible: boolean;
  /** Um diese Person geht es. Ohne Angabe wählt man erst aus den eigenen Kontakten. */
  player?: Player;
  onClose: () => void;
  onBlocked?: () => void;
}

export function SafetySheet({ visible, onClose, ...rest }: Props) {
  return (
    <BottomSheet visible={visible} onClose={onClose}>
      <SafetyContent onClose={onClose} {...rest} />
    </BottomSheet>
  );
}

function SafetyContent({ player: given, onClose, onBlocked }: Omit<Props, 'visible'>) {
  const { state, actions } = useSquad();
  const [picked, setPicked] = useState<Player | undefined>(given);
  const [reason, setReason] = useState<ReportReason>(REPORT_REASONS[0]);
  const [confirming, setConfirming] = useState(false);

  if (!picked) {
    const contacts = [...state.matches, ...state.incoming, ...state.sent].flatMap(({ playerId }) => {
      const player = state.playersById[playerId];
      return player ? [player] : [];
    });
    return (
      <>
        <SheetHeader title="Um wen geht es?" />
        {contacts.length === 0 ? (
          <Text style={styles.text}>Du hast gerade weder Matches noch Anfragen.</Text>
        ) : (
          <ScrollView style={styles.list}>
            {contacts.map((player) => (
              <Pressable key={player.id} onPress={() => setPicked(player)} accessibilityRole="button">
                <PlayerRow
                  player={player}
                  title={playerName(player)}
                  subtitle={state.matches.find(({ playerId }) => playerId === player.id)?.epicName ?? 'Anfrage'}
                />
              </Pressable>
            ))}
          </ScrollView>
        )}
      </>
    );
  }

  return (
    <>
      <SheetHeader title={playerName(picked)} />
      <SingleChoice label="Grund der Meldung" options={REPORT_REASONS} value={reason} onChange={setReason} />
      <Button
        label="Melden"
        icon="flag"
        onPress={() => {
          onClose();
          void actions.reportPlayer(picked.id, reason);
        }}
      />
      <View style={styles.block}>
        <Text style={styles.text}>Nach dem Blockieren ist euer Chat weg und ihr findet euch nicht mehr.</Text>
        <Button
          label={confirming ? 'Wirklich blockieren?' : 'Blockieren'}
          icon="ban"
          variant="secondary"
          onPress={() => {
            if (!confirming) {
              setConfirming(true);
              return;
            }
            onClose();
            onBlocked?.();
            void actions.blockPlayer(picked.id);
          }}
        />
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  list: { flexGrow: 0 },
  text: { color: colors.textMuted, fontSize: 14, lineHeight: 20 },
  block: { gap: 12, paddingTop: 16, borderTopWidth: 1, borderTopColor: colors.surface },
});
