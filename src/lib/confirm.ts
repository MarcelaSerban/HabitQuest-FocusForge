import { Alert, Platform } from 'react-native';

/** Confirmare de ștergere: dialog din browser pe web, Alert pe telefon. */
export function confirmDelete(title: string, message: string, onConfirm: () => void) {
  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined' && window.confirm(`${title}\n\n${message}`)) onConfirm();
    return;
  }
  Alert.alert(title, message, [
    { text: 'Anulează', style: 'cancel' },
    { text: 'Șterge', style: 'destructive', onPress: onConfirm },
  ]);
}
