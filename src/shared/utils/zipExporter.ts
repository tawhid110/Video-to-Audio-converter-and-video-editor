import JSZip from 'jszip';
import {downloadBlob} from './formatters';
import {logFeatureError} from './logger';

export interface ZipEntry {
  filename: string;
  blob: Blob;
}

export async function exportEntriesAsZip(entries: ZipEntry[], archiveName: string): Promise<void> {
  if (entries.length === 0) return;
  try {
    const zip = new JSZip();
    const usedNames = new Set<string>();

    for (const entry of entries) {
      let uniqueName = entry.filename;
      let counter = 1;
      while (usedNames.has(uniqueName)) {
        const dotIndex = entry.filename.lastIndexOf('.');
        uniqueName =
          dotIndex > 0
            ? `${entry.filename.slice(0, dotIndex)}_${counter}${entry.filename.slice(dotIndex)}`
            : `${entry.filename}_${counter}`;
        counter += 1;
      }
      usedNames.add(uniqueName);
      zip.file(uniqueName, entry.blob);
    }

    const content = await zip.generateAsync({
      type: 'blob',
      compression: 'DEFLATE',
      compressionOptions: {level: 6},
    });

    const finalName = archiveName.endsWith('.zip') ? archiveName : `${archiveName}.zip`;
    downloadBlob(content, finalName);
  } catch (error) {
    throw new Error(logFeatureError('shared/zipExporter', 'exportEntriesAsZip', error));
  }
}
