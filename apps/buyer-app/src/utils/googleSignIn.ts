import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';

WebBrowser.maybeCompleteAuthSession();

export async function signInWithGoogleOAuth(params: {
  clientId: string;
  callbackUrl: string;
}): Promise<string | null> {
  const returnUrl = Linking.createURL('auth/google');
  const nonce = `${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
  const authUrl =
    'https://accounts.google.com/o/oauth2/v2/auth' +
    `?client_id=${encodeURIComponent(params.clientId)}` +
    `&redirect_uri=${encodeURIComponent(params.callbackUrl)}` +
    '&response_type=id_token' +
    `&scope=${encodeURIComponent('openid email profile')}` +
    `&nonce=${encodeURIComponent(nonce)}` +
    '&prompt=select_account' +
    `&state=${encodeURIComponent(returnUrl)}`;

  const result = await WebBrowser.openAuthSessionAsync(authUrl, returnUrl);
  if (result.type !== 'success' || !result.url) {
    return null;
  }

  const parsed = Linking.parse(result.url);
  const rawToken = parsed.queryParams?.id_token;
  const rawError = parsed.queryParams?.error;
  const idToken = Array.isArray(rawToken) ? rawToken[0] : rawToken;
  const errCode = Array.isArray(rawError) ? rawError[0] : rawError;

  if (errCode) {
    throw new Error(`Login Google dibatalkan (${errCode}).`);
  }
  if (!idToken) {
    throw new Error('Token Google tidak diterima. Silakan coba lagi.');
  }
  return idToken;
}
