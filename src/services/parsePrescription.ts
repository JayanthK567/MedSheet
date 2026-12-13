import {
  PrescriptionSchema,
  type OutputLanguage,
  type PrescriptionData,
} from '../types/prescription';

function compressImageToBase64(
  file: File,
  maxDimension = 1600
): Promise<{ data: string; mimeType: string }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);

    img.onload = () => {
      URL.revokeObjectURL(url);
      const scale = Math.min(1, maxDimension / Math.max(img.width, img.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);

      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Could not initialize image canvas.'));
        return;
      }

      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
      resolve({
        data: dataUrl.split(',')[1],
        mimeType: 'image/jpeg',
      });
    };

    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Failed to load image file.'));
    };

    img.src = url;
  });
}

export async function parsePrescriptionImage(
  file: File,
  language: OutputLanguage = 'English'
): Promise<PrescriptionData> {
  const payload = await compressImageToBase64(file);

  const res = await fetch('/api/parse', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ...payload, language }),
  });

  const body = await res.json();
  if (!res.ok) {
    throw new Error(body.error || 'Could not read prescription.');
  }

  return PrescriptionSchema.parse(body);
}

export async function translatePrescription(
  prescription: PrescriptionData,
  language: OutputLanguage
): Promise<PrescriptionData> {
  const res = await fetch('/api/parse', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ prescription, language }),
  });

  const body = await res.json();
  if (!res.ok) {
    throw new Error(body.error || 'Could not translate prescription.');
  }

  return PrescriptionSchema.parse(body);
}
