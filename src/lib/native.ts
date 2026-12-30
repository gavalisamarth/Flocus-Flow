import { App as CapApp } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import { SplashScreen } from '@capacitor/splash-screen';
import { StatusBar, Style } from '@capacitor/status-bar';
import type { ThemeMode } from '../types/models';

export const isNativePlatform = (): boolean => Capacitor.isNativePlatform();

export async function syncNativeTheme(theme: ThemeMode): Promise<void> {
  if (!isNativePlatform()) return;
  try {
    await StatusBar.setStyle({
      style: theme === 'dark' ? Style.Dark : Style.Light,
    });
    await StatusBar.setBackgroundColor({
      color: theme === 'dark' ? '#0B0D12' : '#F8FAFC',
    });
  } catch {
    // Safe no-op if platform ignores status bar color
  }
}

export async function initNativeShell(theme: ThemeMode): Promise<void> {
  if (!isNativePlatform()) return;
  await syncNativeTheme(theme);
  try {
    await SplashScreen.hide();
  } catch {
    // Ignore if already hidden
  }
}

/**
 * Registers Android hardware back-button handler.
 * Returns cleanup function. If handler returns true, exit is prevented (e.g., modal closed).
 */
export function registerBackButtonHandler(onBack: () => boolean): () => void {
  if (!isNativePlatform()) return () => {};
  let removed = false;
  let listenerHandle: { remove: () => Promise<void> } | null = null;

  void CapApp.addListener('backButton', ({ canGoBack }) => {
    const handled = onBack();
    if (!handled) {
      if (canGoBack) {
        window.history.back();
      } else {
        void CapApp.exitApp();
      }
    }
  }).then((handle) => {
    if (removed) {
      void handle.remove();
    } else {
      listenerHandle = handle;
    }
  });

  return () => {
    removed = true;
    if (listenerHandle) {
      void listenerHandle.remove();
    }
  };
}

export async function requestNotificationPermission(): Promise<boolean> {
  try {
    if (isNativePlatform()) {
      const check = await LocalNotifications.checkPermissions();
      if (check.display === 'granted') return true;
      const req = await LocalNotifications.requestPermissions();
      return req.display === 'granted';
    }
    if (typeof window !== 'undefined' && 'Notification' in window) {
      if (Notification.permission === 'granted') return true;
      if (Notification.permission === 'default') {
        return (await Notification.requestPermission()) === 'granted';
      }
    }
  } catch {
    // Fallback to in-app toast
  }
  return false;
}

export async function sendFocusNotification(title: string, body: string): Promise<boolean> {
  try {
    if (isNativePlatform()) {
      await LocalNotifications.schedule({
        notifications: [
          {
            id: Math.floor(Date.now() % 2147483000),
            title,
            body,
            schedule: { at: new Date(Date.now() + 250) },
          },
        ],
      });
      return true;
    }
    if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
      new Notification(title, { body });
      return true;
    }
  } catch {
    // Safe fallback
  }
  return false;
}
