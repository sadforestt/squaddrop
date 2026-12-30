import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import type { ComponentProps } from 'react';
import { KeyboardAvoidingView, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { SafetySheet } from '@/components/SafetySheet';
import { Button, Field, Screen, SingleChoice } from '@/components/ui';
import {
  AGE_GROUPS,
  BUILD_MODES,
  EPIC_NAME_MAX,
  EPIC_NAME_MIN,
  PLATFORMS,
  PLAY_STYLES,
  REGIONS,
  SQUAD_SIZES,
} from '@/domain/types';
import type { UserProfile } from '@/domain/types';
import { useSquad } from '@/state/SquadContext';
import { colors } from '@/theme';

const BIO_MAX = 140;
const TIMES_MAX = 60;
const MIC_OPTIONS = ['an', 'aus'] as const;

export default function ProfileScreen() {
  const { profile } = useSquad().state;
  return (
    <Screen title="Profil">
      <KeyboardAvoidingView style={styles.flex} behavior="padding">
        {profile && <ProfileForm saved={profile} />}
      </KeyboardAvoidingView>
    </Screen>
  );
}

function ProfileForm({ saved }: { saved: UserProfile }) {
  const { actions } = useSquad();
  const [safetyOpen, setSafetyOpen] = useState(false);
  const [draft, setDraft] = useState(saved);
  const patch = (changes: Partial<UserProfile>) => setDraft((current) => ({ ...current, ...changes }));

  const cleaned: UserProfile = { ...draft, epicName: draft.epicName.trim(), activeTimes: draft.activeTimes.trim(), bio: draft.bio.trim() };
  const nameTooShort = cleaned.epicName.length < EPIC_NAME_MIN;
  const changed = (Object.keys(cleaned) as (keyof UserProfile)[]).some((key) => cleaned[key] !== saved[key]);

  const save = () => {
    setDraft(cleaned);
    void actions.saveProfile(cleaned);
  };

  return (
    <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <Field label="Epic-Name">
        <TextInput
          value={draft.epicName}
          onChangeText={(epicName) => patch({ epicName })}
          placeholder="Dein Name in Fortnite"
          placeholderTextColor={colors.textMuted}
          style={styles.input}
          autoCapitalize="none"
          autoCorrect={false}
          maxLength={EPIC_NAME_MAX}
          accessibilityLabel="Epic-Name"
        />
        <Text style={styles.hint}>
          {draft.epicName && nameTooShort
            ? `Mindestens ${EPIC_NAME_MIN} Zeichen.`
            : 'Andere sehen ihn erst nach einem Match.'}
        </Text>
      </Field>
      <SingleChoice label="Plattform" options={PLATFORMS} value={draft.platform} onChange={(platform) => patch({ platform })} />
      <SingleChoice label="Teamgröße" options={SQUAD_SIZES} value={draft.squadSize} onChange={(squadSize) => patch({ squadSize })} />
      <SingleChoice label="Bevorzugter Modus" options={BUILD_MODES} value={draft.buildMode} onChange={(buildMode) => patch({ buildMode })} />
      <SingleChoice label="Region" options={REGIONS} value={draft.region} onChange={(region) => patch({ region })} />
      <SingleChoice
        label="Mikrofon"
        options={MIC_OPTIONS}
        value={draft.hasMic ? 'an' : 'aus'}
        onChange={(mic) => patch({ hasMic: mic === 'an' })}
        format={(mic) => (mic === 'an' ? 'Mikro an' : 'Kein Mikro')}
      />
      <SingleChoice label="Spielstil" options={PLAY_STYLES} value={draft.playStyle} onChange={(playStyle) => patch({ playStyle })} />
      <SingleChoice label="Altersgruppe" options={AGE_GROUPS} value={draft.ageGroup} onChange={(ageGroup) => patch({ ageGroup })} />
      <Field label="Online">
        <TextInput
          value={draft.activeTimes}
          onChangeText={(activeTimes) => patch({ activeTimes })}
          placeholder="z. B. werktags ab 20 Uhr"
          placeholderTextColor={colors.textMuted}
          style={styles.input}
          maxLength={TIMES_MAX}
          accessibilityLabel="Online-Zeiten"
        />
      </Field>
      <Field label="Bio">
        <TextInput
          value={draft.bio}
          onChangeText={(bio) => patch({ bio })}
          placeholder="Wann spielst du, wen suchst du?"
          placeholderTextColor={colors.textMuted}
          style={[styles.input, styles.bio]}
          multiline
          maxLength={BIO_MAX}
          accessibilityLabel="Bio"
        />
        <Text style={styles.hint}>
          {draft.bio.length} von {BIO_MAX} Zeichen
        </Text>
      </Field>

      <Button label="Speichern" onPress={save} disabled={!changed || nameTooShort} />

      <View style={styles.safety}>
        <Text style={styles.sectionTitle} accessibilityRole="header">
          Sicherheit
        </Text>
        <SafetyRow icon="flag-outline" label="Nutzer melden" onPress={() => setSafetyOpen(true)} />
        <SafetyRow icon="ban-outline" label="Nutzer blockieren" onPress={() => setSafetyOpen(true)} />
      </View>

      <SafetySheet visible={safetyOpen} onClose={() => setSafetyOpen(false)} />

      <Text style={styles.disclaimer}>
        SquadDrop ist ein inoffizielles Fanprojekt und hat nichts mit Epic Games zu tun. Fortnite ist eine Marke von
        Epic Games, Inc.
      </Text>
    </ScrollView>
  );
}

function SafetyRow({ icon, label, onPress }: { icon: ComponentProps<typeof Ionicons>['name']; label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.safetyRow, pressed && styles.pressed]} accessibilityRole="button">
      <Ionicons name={icon} size={20} color="#F87171" />
      <Text style={styles.safetyLabel}>{label}</Text>
      <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { paddingHorizontal: 20, paddingBottom: 32, gap: 24 },
  input: { minHeight: 50, paddingHorizontal: 16, paddingVertical: 12, borderRadius: 12, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, color: colors.text, fontSize: 16 },
  bio: { minHeight: 92, textAlignVertical: 'top' },
  hint: { color: colors.textMuted, fontSize: 13 },
  safety: { marginTop: 8 },
  sectionTitle: { color: colors.text, fontSize: 18, fontWeight: '700', marginBottom: 4 },
  safetyRow: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 52, borderBottomWidth: 1, borderBottomColor: colors.surface },
  safetyLabel: { flex: 1, color: colors.text, fontSize: 16 },
  pressed: { opacity: 0.6 },
  disclaimer: { color: colors.textMuted, fontSize: 13, lineHeight: 19 },
});
