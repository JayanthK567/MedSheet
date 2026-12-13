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
2. Summarize the diagnosis in 1-2 plain-English sentences under "diagnosisSummary" so a patient without medical training understands what condition is being treated. If no diagnosis is written on the slip, state "No specific diagnosis written on the prescription."
3. Extract "overallDuration" if an overall course length or review/follow-up timeframe is written (e.g., "5 days", "2 weeks", "Review after 7 days"). If not mentioned, return "Not specified".
4. Separate prior or ongoing medication history from newly prescribed medications:
   - Put medications listed under sections like "Past History", "Previous Rx", "Previous Investigations & Rx", or marked as already being taken ("On ...") into "medicationHistory" as clear strings (including dose/dates if written). If none is present, return an empty array [].
   - Put only the newly prescribed medications into "medications".
5. For every prescribed medication, explain what it is usually used for in plain language under "commonUse".
6. Assign an integer "confidenceScore" from 0 to 100 representing how certain you are of the handwritten drug name and dosage (90-100 if clear, 50-79 if partially unclear, below 50 if heavily smudged or ambiguous). Note ambiguities in "notes".
7. Under "generalAdvice", include any non-medication advice written by the doctor PLUS 2-4 practical, safe, everyday supportive care suggestions tailored to the patient's diagnosis or symptoms (for example, "Inhale warm steam frequently" if the patient has a cold or congestion, or "Stay well-hydrated with warm fluids").
8. If metadata like patient name, hospital, or date is missing, use "Not specified".`;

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
            diagnosisSummary: { type: Type.STRING },
            overallDuration: { type: Type.STRING },
            medicationHistory: { type: Type.ARRAY, items: { type: Type.STRING } },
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
                  commonUse: { type: Type.STRING },
                  notes: { type: Type.STRING },
                  confidenceScore: { type: Type.INTEGER },
                },
                required: [
                  'name',
                  'dosage',
                  'frequency',
                  'timing',
                  'foodInstruction',
                  'duration',
                  'commonUse',
                  'notes',
                  'confidenceScore',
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
            'diagnosisSummary',
            'overallDuration',
            'medicationHistory',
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
