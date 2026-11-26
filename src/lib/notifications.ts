import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

const CHANNEL_ID = 'habits';

/** Comportamentul când vine o notificare cât timp aplicația e deschisă. */
export function setupNotificationHandler() {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

/** Cere permisiunea sistemului pentru notificări (apelat la pornirea aplicației și la salvarea unui reminder). */
export async function ensureNotificationPermission(): Promise<boolean> {
  try {
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
        name: 'Reminder-uri obiceiuri',
        importance: Notifications.AndroidImportance.HIGH,
      });
    }
    const current = await Notifications.getPermissionsAsync();
    if (current.granted) return true;
    const asked = await Notifications.requestPermissionsAsync();
    return asked.granted;
  } catch {
    return false;
  }
}

type ReminderHabit = {
  id: number;
  name: string;
  icon: string;
  frequency_type: string;
  target_days: number[];
  reminder_time: string | null;
};

const idFor = (habitId: number, suffix: string | number) => `habit-${habitId}-${suffix}`;

/** Anulează toate notificările programate pentru un obicei. */
export async function cancelHabitReminders(habitId: number) {
  try {
    const ids = [idFor(habitId, 'd'), ...[0, 1, 2, 3, 4, 5, 6].map((d) => idFor(habitId, d))];
    await Promise.all(ids.map((id) => Notifications.cancelScheduledNotificationAsync(id)));
  } catch {
    // dacă nu există nimic de anulat, e în regulă
  }
}

/**
 * (Re)programează notificările unui obicei: întâi le anulează pe cele vechi,
 * apoi, dacă are oră de reminder, programează una zilnică (every_day) sau câte una pe fiecare zi aleasă.
 */
export async function scheduleHabitReminders(habit: ReminderHabit) {
  await cancelHabitReminders(habit.id);
  if (!habit.reminder_time) return;
  const [hour, minute] = habit.reminder_time.split(':').map(Number);
  if (!Number.isInteger(hour) || !Number.isInteger(minute)) return;

  const content = { title: `${habit.icon} ${habit.name}`, body: 'E timpul pentru obiceiul tău de azi.' };
  try {
    if (habit.frequency_type === 'every_day') {
      await Notifications.scheduleNotificationAsync({
        identifier: idFor(habit.id, 'd'),
        content,
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour, minute, channelId: CHANNEL_ID },
      });
      return;
    }
    for (const d of habit.target_days) {
      await Notifications.scheduleNotificationAsync({
        identifier: idFor(habit.id, d),
        content,
        // expo-notifications: weekday 1 = duminică ... 7 = sâmbătă, la noi 0 = duminică ... 6 = sâmbătă
        trigger: { type: Notifications.SchedulableTriggerInputTypes.WEEKLY, weekday: d + 1, hour, minute, channelId: CHANNEL_ID },
      });
    }
  } catch {
    // dacă programarea eșuează (permisiune refuzată), aplicația merge mai departe fără reminder
  }
}
