import { GoogleGenAI, Type } from '@google/genai';

export async function POST(request: Request) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return Response.json(
      { error: 'Missing GEMINI_API_KEY on server.' },
      { status: 500 }
    );
  }

  try {
    const { data, mimeType } = (await request.json()) as {
      data?: string;
      mimeType?: string;
    };

    if (!data || !mimeType) {
      return Response.json(
        { error: 'Missing image payload.' },
        { status: 400 }
      );
    }

    const ai = new GoogleGenAI({ apiKey });

    const prompt = `You are a clinical pharmacist assistant translating a handwritten hospital prescription into clear, patient-friendly instructions.
Rules:
1. Expand medical shorthand (e.g., OD -> Once daily, BD -> Twice daily, TID -> Three times daily, HS -> At bedtime, SOS -> As needed, PC -> After food, AC -> Before food).
2. Never guess an unreadable drug name or dosage. If any word or number is ambiguous, provide your best reading, set confidence to "uncertain", and explain what needs pharmacist verification in "notes".
3. If metadata like patient name, hospital, or date is missing, use "Not specified".`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash-lite',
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
      return Response.json(
        { error: 'No response returned from Gemini.' },
        { status: 502 }
      );
    }

    return new Response(response.text, {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Failed to parse prescription.';
    return Response.json({ error: message }, { status: 500 });
  }
}
