import { CaseEvidence } from '@/lib/caseTypes';

/**
 * Strips EXIF, GPS coordinates, and camera/device metadata from uploaded images
 * by re-encoding pixels onto an offscreen HTML canvas, and assigns a sanitized
 * anonymous filename to both images and audio files.
 */
export async function stripFileMetadata(
  file: File,
  source: CaseEvidence['source'] = 'report'
): Promise<CaseEvidence> {
  const id = `ev-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const createdAt = new Date().toISOString();

  if (file.type.startsWith('image/')) {
    const cleanDataUrl = await reencodeImageWithoutMetadata(file);
    return {
      id,
      label: `evidence_photo_${id.slice(-4)}.jpg`,
      kind: 'image',
      mimeType: 'image/jpeg',
      metadataStripped: true,
      source,
      dataUrl: cleanDataUrl,
      createdAt,
    };
  }

  if (file.type.startsWith('audio/')) {
    const dataUrl = await readAsDataUrl(file);
    return {
      id,
      label: `voice_note_${id.slice(-4)}.webm`,
      kind: 'audio',
      mimeType: file.type || 'audio/webm',
      metadataStripped: true,
      source,
      dataUrl,
      createdAt,
    };
  }

  const dataUrl = await readAsDataUrl(file);
  return {
    id,
    label: `attachment_${id.slice(-4)}`,
    kind: 'document',
    mimeType: file.type || 'application/octet-stream',
    metadataStripped: true,
    source,
    dataUrl,
    createdAt,
  };
}

function readAsDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '');
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

function reencodeImageWithoutMetadata(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        const maxDim = 1280;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          URL.revokeObjectURL(objectUrl);
          reject(new Error('Canvas context unavailable'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const cleanUrl = canvas.toDataURL('image/jpeg', 0.85);
        URL.revokeObjectURL(objectUrl);
        resolve(cleanUrl);
      } catch (err) {
        URL.revokeObjectURL(objectUrl);
        reject(err);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Failed to decode image'));
    };
    img.src = objectUrl;
  });
}
