import { Platform } from 'react-native';

export class UnauthorizedError extends Error {
  constructor() {
    super('Unauthorized');
    this.name = 'UnauthorizedError';
  }
}

export class DuplicateScanError extends Error {
  existingScanId: number;
  constructor(existingScanId: number) {
    super("You've already scanned this outfit");
    this.name = 'DuplicateScanError';
    this.existingScanId = existingScanId;
  }
}

let authToken: string | null = null;

export function setApiToken(token: string | null) {
  authToken = token;
}

function getBaseUrl(): string {
  return `https://${process.env.EXPO_PUBLIC_DOMAIN}`;
}

function getHeaders(): Record<string, string> {
  const headers: Record<string, string> = {};
  if (authToken) {
    headers['Authorization'] = `Bearer ${authToken}`;
  }
  return headers;
}

export function getImageUrl(imagePath: string): string {
  if (!imagePath) return '';
  const filename = imagePath.split('/').pop();
  return `${getBaseUrl()}/api/uploads/${filename}`;
}

export async function uploadScan(imageUri: string): Promise<{ id: number }> {
  const formData = new FormData();

  if (Platform.OS === 'web') {
    const response = await fetch(imageUri);
    const blob = await response.blob();
    formData.append('image', blob, 'outfit.jpg');
  } else {
    // @ts-expect-error -- React Native FormData accepts {uri,type,name} objects
    formData.append('image', { uri: imageUri, type: 'image/jpeg', name: 'outfit.jpg' });
  }

  const res = await fetch(`${getBaseUrl()}/api/scan`, {
    method: 'POST',
    headers: getHeaders(),
    body: formData,
  });

  if (res.status === 401) {
    throw new UnauthorizedError();
  }

  if (res.status === 409) {
    const body = await res.json().catch(() => ({}));
    const dupBody = body as { duplicate?: boolean; existingScanId?: number };
    if (dupBody.duplicate && dupBody.existingScanId) {
      throw new DuplicateScanError(dupBody.existingScanId);
    }
  }

  if (!res.ok) {
    const errBody = await res.json().catch(() => ({}));
    throw new Error((errBody as { error?: string }).error || 'Analysis failed');
  }

  return res.json() as Promise<{ id: number }>;
}

export async function deleteAccount(): Promise<void> {
  const res = await fetch(`${getBaseUrl()}/api/auth/me`, {
    method: 'DELETE',
    headers: getHeaders(),
  });
  if (res.status === 401) {
    throw new UnauthorizedError();
  }

  if (!res.ok) {
    throw new Error('Failed to delete account');
  }
}
