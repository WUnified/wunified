import { Platform, Share } from 'react-native';

import { exportCurrentUserData, type PersonalDataExport } from '../../lib/db';

// e.g. "wunified-data-2026-12-03.json"; date only, so the name is stable for a day.
export function exportFileName(exportedAt: string): string {
  return `wunified-data-${exportedAt.slice(0, 10)}.json`;
}

// Pretty-printed so a student can open and read the file without tools.
export function serializeExport(data: PersonalDataExport): string {
  return JSON.stringify(data, null, 2);
}

// How long the blob URL stays valid after the click. Firefox and Safari read it
// asynchronously, and revoking it in the same tick can cancel the download.
export const REVOKE_DELAY_MS = 10_000;

function downloadInBrowser(fileName: string, contents: string): void {
  const url = URL.createObjectURL(new Blob([contents], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  // Older Firefox only follows a click on a link that is in the document.
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), REVOKE_DELAY_MS);
}

// Web downloads a .json file. Phones open the system share sheet with the JSON text,
// so the student can save it to Files, AirDrop it, or email it to themselves; this
// avoids adding expo-file-system and expo-sharing just to write a temporary file.
export async function saveDataExport(): Promise<void> {
  const data = await exportCurrentUserData();
  const fileName = exportFileName(data.exportedAt);
  const contents = serializeExport(data);

  if (Platform.OS === 'web') {
    downloadInBrowser(fileName, contents);
    return;
  }

  await Share.share({ title: fileName, message: contents });
}
