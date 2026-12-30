import * as Haptics from 'expo-haptics';

/** Haptik ist Beiwerk: Fehler (z. B. im Web) werden bewusst ignoriert. */
export const tapFeedback = () => {
  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
};

export const successFeedback = () => {
  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
};
