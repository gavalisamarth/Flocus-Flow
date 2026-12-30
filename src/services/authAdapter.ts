import type { SessionRecord } from '../types/models';

export interface AuthAdapter {
  mode: 'mock' | 'google';
  signInWithGoogle(): Promise<SessionRecord>;
  createLocalSession(displayName: string, email: string): Promise<SessionRecord>;
  signOut(): Promise<void>;
}

class MockAuthAdapter implements AuthAdapter {
  public readonly mode = 'mock' as const;

  public async signInWithGoogle(): Promise<SessionRecord> {
    await new Promise((r) => setTimeout(r, 300));
    return {
      id: 'active',
      provider: 'google',
      email: 'student@example.com',
      displayName: 'Local Google Preview',
      createdAt: new Date().toISOString(),
    };
  }

  public async createLocalSession(displayName: string, email: string): Promise<SessionRecord> {
    return {
      id: 'active',
      provider: 'local',
      email: email.trim() || 'local@focusflow.app',
      displayName: displayName.trim() || 'Local User',
      createdAt: new Date().toISOString(),
    };
  }

  public async signOut(): Promise<void> {
    // Cleared in IndexedDB session table
  }
}

class GoogleOAuthAdapter implements AuthAdapter {
  public readonly mode = 'google' as const;
  private readonly clientId: string;

  constructor(clientId: string) {
    this.clientId = clientId;
  }

  public async signInWithGoogle(): Promise<SessionRecord> {
    const redirectUri = window.location.origin;
    const scope = encodeURIComponent('openid email profile');
    const authUrl =
      `https://accounts.google.com/o/oauth2/v2/auth?client_id=${encodeURIComponent(this.clientId)}` +
      `&redirect_uri=${encodeURIComponent(redirectUri)}&response_type=token&scope=${scope}`;
    window.location.assign(authUrl);
    return new MockAuthAdapter().signInWithGoogle();
  }

  public async createLocalSession(displayName: string, email: string): Promise<SessionRecord> {
    return new MockAuthAdapter().createLocalSession(displayName, email);
  }

  public async signOut(): Promise<void> {
    try {
      sessionStorage.removeItem('ff_google_token');
    } catch {
      // ignore
    }
  }
}

export function createAuthAdapter(): AuthAdapter {
  const mode = import.meta.env.VITE_AUTH_MODE;
  const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID || '';
  if (mode === 'google' && clientId) {
    return new GoogleOAuthAdapter(clientId);
  }
  return new MockAuthAdapter();
}

export const authAdapter = createAuthAdapter();
