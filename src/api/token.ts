import AsyncStorage from '@react-native-async-storage/async-storage';

const ACCESS_TOKEN_KEY = 'accessToken';

let cachedToken: string | null | undefined;

export async function setAccessToken(token: string | null) {
  cachedToken = token;

  if (token) {
    await AsyncStorage.setItem(ACCESS_TOKEN_KEY, token);
    return;
  }

  await AsyncStorage.removeItem(ACCESS_TOKEN_KEY);
}

export async function getAccessToken() {
  if (cachedToken !== undefined) {
    return cachedToken;
  }

  cachedToken = await AsyncStorage.getItem(ACCESS_TOKEN_KEY);
  return cachedToken;
}
