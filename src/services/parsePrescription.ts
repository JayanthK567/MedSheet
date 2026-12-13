import { GoogleGenAI, Type } from '@google/genai';
import { PrescriptionSchema, type PrescriptionData } from '../types/prescription';

function fileToBase64(file: File): Promise<{ data: string; mimeType: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      const base64 = result.split(',')[1];
      resolve({ data: base64, mimeType: file.type || 'image/jpeg' });
    };
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.readAsDataURL(file);
  });
}

export async function parsePrescriptionImage(file: File): Promise<PrescriptionData> {
  const apiKey = import.meta.env.VITE_GEMINI_API_KEY as string | undefined;
  if (!apiKey) {
    throw new Error('Missing VITE_GEMINI_API_KEY in .env.local');
  }

  const ai = new GoogleGenAI({ apiKey });
  const { data, mimeType } = await fileToBase64(file);

  const prompt = `You are a clinical pharmacist assistant translating a handwritten hospital prescription into clear, patient-friendly instructions.
Rules:
1. Expand medical shorthand (e.g., OD -> Once daily, BD -> Twice daily, TID -> Three times daily, HS -> At bedtime, SOS -> As needed, PC -> After food, AC -> Before food).
2. Never guess an unreadable drug name or dosage. If any word or number is ambiguous, provide your best reading, set confidence to "uncertain", and explain what needs pharmacist verification in "notes".
3. If metadata like patient name, hospital, or date is missing, use "Not specified".`;

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: [
      { inlineData: { mimeType, data } },
      { text: prompt },
    ],
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          patientName: { type: Type.STRING },
          doctorOrHospital: { type: Type.STRING },
          date: { type: Type.STRING },
          diagnosis: { type: Type.STRING },
          medications: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                name: { type: Type.STRING },
                dosage: { type: Type.STRING },
                frequency: { type: Type.STRING },
                timing: { type: Type.ARRAY, items: { type: Type.STRING } },
                foodInstruction: {
                  type: Type.STRING,
                  enum: ['Before food', 'After food', 'With food', 'Anytime'],
                },
                duration: { type: Type.STRING },
                notes: { type: Type.STRING },
                confidence: { type: Type.STRING, enum: ['high', 'uncertain'] },
              },
              required: [
                'name',
                'dosage',
                'frequency',
                'timing',
                'foodInstruction',
                'duration',
                'notes',
                'confidence',
              ],
            },
          },
          generalAdvice: { type: Type.ARRAY, items: { type: Type.STRING } },
        },
        required: [
          'patientName',
          'doctorOrHospital',
          'date',
          'diagnosis',
          'medications',
          'generalAdvice',
        ],
      },
    },
  });

  if (!response.text) {
    throw new Error('No response returned from Gemini.');
  }

  return PrescriptionSchema.parse(JSON.parse(response.text));
}
