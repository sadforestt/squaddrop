import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text } from 'react-native';

import { BottomSheet, SheetHeader } from './BottomSheet';
import { Button, MultiChoice, SingleChoice } from './ui';

import { countActiveFilters, EMPTY_FILTERS, matchesFilters } from '@/domain/filters';
import { BUILD_MODES, PLATFORMS, SQUAD_SIZES } from '@/domain/types';
import type { DeckFilters, MicFilter, Player } from '@/domain/types';
import { accentText } from '@/theme';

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
    <BottomSheet visible={visible} onClose={onClose}>
      <FilterForm {...rest} />
    </BottomSheet>
  );
}

function FilterForm({ filters, players, onApply }: Omit<Props, 'visible' | 'onClose'>) {
  const [draft, setDraft] = useState(filters);
  const patch = (changes: Partial<DeckFilters>) => setDraft((current) => ({ ...current, ...changes }));
  const hits = players.filter((player) => matchesFilters(player, draft)).length;

  return (
    <>
      <SheetHeader
        title="Filter"
        action={
          countActiveFilters(draft) > 0 && (
            <Pressable onPress={() => setDraft(EMPTY_FILTERS)} hitSlop={12} accessibilityRole="button">
              <Text style={styles.reset}>Zurücksetzen</Text>
            </Pressable>
          )
        }
      />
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
    </>
  );
}

const styles = StyleSheet.create({
  scroll: { flexGrow: 0 },
  reset: { color: accentText, fontSize: 15, fontWeight: '600' },
  fields: { gap: 20 },
});
