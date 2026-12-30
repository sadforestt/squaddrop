import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { SlideInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button, MultiChoice, SingleChoice } from './ui';

import { countActiveFilters, EMPTY_FILTERS, matchesFilters } from '@/domain/filters';
import { BUILD_MODES, PLATFORMS, SQUAD_SIZES } from '@/domain/types';
import type { DeckFilters, MicFilter, Player } from '@/domain/types';
import { accentText, colors } from '@/theme';

const MIC_LABELS: Record<MicFilter, string> = { egal: 'Egal', mit: 'Mit Mikro', ohne: 'Ohne Mikro' };
const MIC_OPTIONS = ['egal', 'mit', 'ohne'] as const;

interface Props {
  visible: boolean;
  filters: DeckFilters;
  /** Alle Spieler im Deck, für die Trefferzahl auf dem Button. */
  players: Player[];
  onApply: (filters: DeckFilters) => void;
  onClose: () => void;
}

export function FilterSheet({ visible, onClose, ...rest }: Props) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
      statusBarTranslucent
      navigationBarTranslucent
    >
      <View style={styles.root}>
        <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Filter schließen" />
        {/* Wird bei jedem Öffnen neu aufgebaut, der Entwurf startet also bei den aktiven Filtern. */}
        {visible && <SheetContent {...rest} />}
      </View>
    </Modal>
  );
}

function SheetContent({ filters, players, onApply }: Omit<Props, 'visible' | 'onClose'>) {
  const insets = useSafeAreaInsets();
  const [draft, setDraft] = useState(filters);
  const patch = (changes: Partial<DeckFilters>) => setDraft((current) => ({ ...current, ...changes }));
  const hits = players.filter((player) => matchesFilters(player, draft)).length;

  return (
    <Animated.View
      entering={SlideInDown.duration(260)}
      style={[styles.sheet, { paddingBottom: insets.bottom + 16 }]}
      accessibilityViewIsModal
    >
      <View style={styles.header}>
        <Text style={styles.title} accessibilityRole="header">
          Filter
        </Text>
        {countActiveFilters(draft) > 0 && (
          <Pressable onPress={() => setDraft(EMPTY_FILTERS)} hitSlop={12} accessibilityRole="button">
            <Text style={styles.reset}>Zurücksetzen</Text>
          </Pressable>
        )}
      </View>
      <ScrollView contentContainerStyle={styles.fields} style={styles.scroll}>
        <MultiChoice
          label="Teamgröße"
          options={SQUAD_SIZES}
          values={draft.squadSizes}
          onChange={(squadSizes) => patch({ squadSizes })}
        />
        <MultiChoice
          label="Spielmodus"
          options={BUILD_MODES}
          values={draft.buildModes}
          onChange={(buildModes) => patch({ buildModes })}
        />
        <SingleChoice
          label="Mikrofon"
          options={MIC_OPTIONS}
          value={draft.mic}
          onChange={(mic) => patch({ mic })}
          format={(mic) => MIC_LABELS[mic]}
        />
        <MultiChoice
          label="Plattform"
          options={PLATFORMS}
          values={draft.platforms}
          onChange={(platforms) => patch({ platforms })}
        />
      </ScrollView>
      <Button label={`${hits} Spieler anzeigen`} onPress={() => onApply(draft)} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, justifyContent: 'flex-end' },
  backdrop: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(2,6,23,0.65)' },
  sheet: {
    maxHeight: '88%',
    padding: 20,
    gap: 20,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    backgroundColor: colors.background,
    borderTopWidth: 1,
    borderColor: colors.border,
  },
  scroll: { flexGrow: 0 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { color: colors.text, fontSize: 22, fontWeight: '800' },
  reset: { color: accentText, fontSize: 15, fontWeight: '600' },
  fields: { gap: 20 },
});
