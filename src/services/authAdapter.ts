export interface AuthUser {
  id: string;
  email: string;
  displayName: string;
  provider: 'mock' | 'google';
  accessToken?: string;
}

export interface AuthAdapter {
  mode: 'mock' | 'google';
  signInWithGoogle(): Promise<AuthUser>;
  continueInDemoMode(): Promise<AuthUser>;
  signOut(): Promise<void>;
}

class MockAuthAdapter implements AuthAdapter {
  public readonly mode = 'mock' as const;

  public async signInWithGoogle(): Promise<AuthUser> {
    await new Promise((r) => setTimeout(r, 420));
    return {
      id: 'hunter-primary',
      email: 'gavalisamarth2007@gmail.com',
      displayName: 'Samarth // Hunter-01',
      provider: 'google',
      accessToken: 'mock_oauth_pkce_token_local',
    };
  }

  public async continueInDemoMode(): Promise<AuthUser> {
    return {
      id: 'hunter-primary',
      email: 'local.hunter@questboard.app',
      displayName: 'Samarth // Local Mode',
      provider: 'mock',
    };
  }

  public async signOut(): Promise<void> {
    // Local session clear handled by app state
  }
}

/**
 * Live Google OAuth 2.0 OIDC (PKCE) adapter stub.
 * Activate via VITE_AUTH_MODE=google and VITE_GOOGLE_CLIENT_ID in .env.
 */
class GoogleOAuthAdapter implements AuthAdapter {
  public readonly mode = 'google' as const;
  private readonly clientId: string;

  constructor(clientId: string) {
    this.clientId = clientId;
  }

  public async signInWithGoogle(): Promise<AuthUser> {
    if (!this.clientId) {
      throw new Error('VITE_GOOGLE_CLIENT_ID is missing. Falling back to local demo mode.');
    }
    const redirectUri = window.location.origin;
    const scope = encodeURIComponent('openid email profile https://www.googleapis.com/auth/drive.readonly');
    const authUrl =
      `https://accounts.google.com/o/oauth2/v2/auth?client_id=${encodeURIComponent(this.clientId)}` +
      `&redirect_uri=${encodeURIComponent(redirectUri)}&response_type=token&scope=${scope}`;
    window.location.assign(authUrl);
    // Return placeholder until browser redirects back
    return new MockAuthAdapter().signInWithGoogle();
  }

  public async continueInDemoMode(): Promise<AuthUser> {
    return new MockAuthAdapter().continueInDemoMode();
  }

  public async signOut(): Promise<void> {
    sessionStorage.removeItem('ff_google_token');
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
