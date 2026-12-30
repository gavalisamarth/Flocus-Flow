import { Capacitor } from '@capacitor/core';
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';
import { LocalNotifications } from '@capacitor/local-notifications';
import { SplashScreen } from '@capacitor/splash-screen';
import { StatusBar, Style } from '@capacitor/status-bar';

export const isNativePlatform = (): boolean => Capacitor.isNativePlatform();

/**
 * Configures native mobile chrome (StatusBar, SplashScreen) when running inside Capacitor.
 * Safely no-ops on desktop/mobile browsers.
 */
export async function initNativeShell(): Promise<void> {
  if (!isNativePlatform()) return;

  try {
    await StatusBar.setStyle({ style: Style.Dark });
    await StatusBar.setBackgroundColor({ color: '#04060C' });
  } catch {
    // Ignore on platforms that don't expose StatusBar color control
  }

  try {
    await SplashScreen.hide();
  } catch {
    // Ignore if splash already hidden
  }
}

export async function hapticTap(): Promise<void> {
  if (!isNativePlatform()) return;
  try {
    await Haptics.impact({ style: ImpactStyle.Light });
  } catch {
    // Safe fallback
  }
}

export async function hapticClear(): Promise<void> {
  if (!isNativePlatform()) return;
  try {
    await Haptics.notification({ type: NotificationType.Success });
  } catch {
    // Safe fallback
  }
}

export async function hapticLevelUp(): Promise<void> {
  if (!isNativePlatform()) return;
  try {
    await Haptics.impact({ style: ImpactStyle.Heavy });
    setTimeout(() => {
      void Haptics.notification({ type: NotificationType.Success });
    }, 120);
  } catch {
    // Safe fallback
  }
}

export async function requestNativeNotificationPermission(): Promise<boolean> {
  if (!isNativePlatform()) {
    if ('Notification' in window) {
      if (Notification.permission === 'granted') return true;
      if (Notification.permission === 'default') {
        const res = await Notification.requestPermission();
        return res === 'granted';
      }
    }
    return false;
  }

  try {
    const status = await LocalNotifications.checkPermissions();
    if (status.display === 'granted') return true;
    const req = await LocalNotifications.requestPermissions();
    return req.display === 'granted';
  } catch {
    return false;
  }
}

export async function sendNativeNotification(title: string, body: string): Promise<boolean> {
  if (!isNativePlatform()) {
    if ('Notification' in window && Notification.permission === 'granted') {
      try {
        new Notification(title, { body });
        return true;
      } catch {
        return false;
      }
    }
    return false;
  }

  try {
    await LocalNotifications.schedule({
      notifications: [
        {
          id: Math.floor(Date.now() % 2147483000),
          title,
          body,
          schedule: { at: new Date(Date.now() + 300) },
          actionTypeId: '',
          extra: null,
        },
      ],
    });
    return true;
  } catch {
    return false;
  }
}
