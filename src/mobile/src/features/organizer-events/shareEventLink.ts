import { Platform, Share } from 'react-native';

export async function shareEventLink(url: string): Promise<'copied' | 'shared'> {
  if (Platform.OS === 'web') {
    if (typeof navigator === 'undefined' || !navigator.clipboard?.writeText) {
      throw new Error('Cópia indisponível');
    }
    await navigator.clipboard.writeText(url);
    return 'copied';
  }
  await Share.share({ message: url });
  return 'shared';
}
