import { GoogleGenAI, Type } from '@google/genai';

const RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    patientName: { type: Type.STRING },
    doctorOrHospital: { type: Type.STRING },
    date: { type: Type.STRING },
    diagnosis: { type: Type.STRING },
    diagnosisSummary: { type: Type.STRING },
    overallDuration: { type: Type.STRING },
    patientStats: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          label: { type: Type.STRING },
          value: { type: Type.STRING },
        },
        required: ['label', 'value'],
      },
    },
    medicationHistory: { type: Type.ARRAY, items: { type: Type.STRING } },
    medications: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          name: { type: Type.STRING },
          similarMedication: { type: Type.STRING },
          dosage: { type: Type.STRING },
          route: { type: Type.STRING },
          frequency: { type: Type.STRING },
          timing: { type: Type.ARRAY, items: { type: Type.STRING } },
          foodInstruction: { type: Type.STRING },
          duration: { type: Type.STRING },
          commonUse: { type: Type.STRING },
          usageDetails: { type: Type.STRING },
          confidenceScore: { type: Type.INTEGER },
        },
        required: [
          'name',
          'similarMedication',
          'dosage',
          'route',
          'frequency',
          'timing',
          'foodInstruction',
          'duration',
          'commonUse',
          'usageDetails',
          'confidenceScore',
        ],
      },
    },
    suggestedTests: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          name: { type: Type.STRING },
          details: { type: Type.STRING },
          confidenceScore: { type: Type.INTEGER },
        },
        required: ['name', 'details', 'confidenceScore'],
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
    'patientStats',
    'medicationHistory',
    'medications',
    'suggestedTests',
    'generalAdvice',
  ],
};

export async function POST(request: Request) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return Response.json(
      { error: 'Missing GEMINI_API_KEY on server.' },
      { status: 500 }
    );
  }

  try {
    const body = (await request.json()) as {
      data?: string;
      mimeType?: string;
      language?: string;
      prescription?: unknown;
    };

    const targetLanguage = body.language?.trim() || 'English';
    const ai = new GoogleGenAI({ apiKey });

    if (body.prescription) {
      const translatePrompt = `You are a clinical pharmacist assistant translating an existing structured medication instruction sheet into ${targetLanguage}.

Rules:
1. Translate all patient-facing explanations, instructions, and notes into natural, clear ${targetLanguage}:
   - "diagnosis", "diagnosisSummary", "overallDuration"
   - "patientStats[].label"
   - "medications[].commonUse", "dosage", "route", "frequency", "timing", "foodInstruction", "duration", "usageDetails"
   - "suggestedTests[].details"
   - "medicationHistory"
   - "generalAdvice"
2. Keep official medication names ("medications[].name", "medications[].similarMedication") and diagnostic test names ("suggestedTests[].name") in official English pharmaceutical/medical terminology so pharmacists and labs can read them accurately.
3. Preserve all numeric values, dosages, dates, and "confidenceScore" numbers unchanged.`;

      const response = await ai.models.generateContent({
        model: 'gemini-3.5-flash-lite',
        contents: [
          { text: translatePrompt },
          { text: JSON.stringify(body.prescription) },
        ],
        config: {
          responseMimeType: 'application/json',
          responseSchema: RESPONSE_SCHEMA,
        },
      });

      if (!response.text) {
        return Response.json(
          { error: 'No translation returned from Gemini.' },
          { status: 502 }
        );
      }

      return new Response(response.text, {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const { data, mimeType } = body;
    if (!data || !mimeType) {
      return Response.json(
        { error: 'Missing image payload.' },
        { status: 400 }
      );
    }

    const prompt = `You are a clinical pharmacist assistant translating a handwritten hospital prescription into complete, accurate, patient-friendly instructions.

Output Language Rule:
- Write all patient-facing fields ("diagnosis", "diagnosisSummary", "overallDuration", "patientStats[].label", "medications[].commonUse", "dosage", "route", "frequency", "timing", "foodInstruction", "duration", "usageDetails", "suggestedTests[].details", "medicationHistory", and "generalAdvice") in clear, natural ${targetLanguage}.
- Keep official medication names ("medications[].name", "medications[].similarMedication") and clinical test names ("suggestedTests[].name") in official English pharmaceutical/medical terminology so pharmacists and labs can fulfill them accurately.

Strict Clinical Rules:
1. OFFICIAL MEDICATION SPELLING WHEN SURETY IS HIGH:
   - When "confidenceScore" is 80 or higher, DO NOT copy sloppy or abbreviated handwriting verbatim—write the accurate, official pharmaceutical spelling (keeping the dosage form prefix like Tab., Cap., Syp., Drops, Ointment, Inj. and exact strength, e.g., "Tab. Amoxicillin + Clavulanic Acid (625 mg)").
   - When "confidenceScore" is below 80, write your closest legible reading in "name" without guessing an official name with false certainty.
2. CONDITIONAL CLOSEST SOUND-ALIKE MEDICATION ("similarMedication"):
   - If "confidenceScore" is 80 or higher, ALWAYS set "similarMedication" to "" (empty string).
   - If "confidenceScore" is below 80, check whether there is a real, clinically plausible sound-alike or look-alike medication that closely matches the handwriting AND the patient's condition. If there is a close match, write that official medication name; if nothing is close, ALWAYS set "similarMedication" to "".
3. DO NOT MISS ANY MEDICATION USAGE DETAILS:
   - Capture exact "dosage", "route", "frequency" (expanding shorthand while keeping numeric patterns like 1-0-1), exact "foodInstruction" qualifiers, and EVERY extra written instruction in "usageDetails" (tapering schedules, SOS triggers, max daily limits, "do not crush", "shake well", plus handwriting ambiguity notes).
4. PATIENT STATS & VITALS ("patientStats"):
   - Extract all patient measurements and vitals recorded anywhere on the slip (SpO2 / O2, Weight, Height, BMI, Temperature, Blood Pressure, Pulse, Respiratory Rate, Blood Sugar) as { "label", "value" } pairs with units. Return [] if none are written.
5. SEPARATE SUGGESTED TESTS / INVESTIGATIONS:
   - Extract all lab tests, blood tests, scans, or X-rays written on the slip into "suggestedTests" with "name", "details", and "confidenceScore" (0-100). Return [] if none.
6. SEPARATE PATIENT MEDICATION HISTORY:
   - Put prior or ongoing medications listed under "Past History", "Previous Rx", or marked "On ..." into "medicationHistory". Put only newly prescribed medications into "medications".
7. DO NOT CONTRADICT THE DOCTOR'S WRITTEN SUGGESTIONS:
   - First extract every piece of advice, diet instruction, or restriction written by the doctor into "generalAdvice".
   - Then, ONLY if it does not conflict with anything the doctor wrote, the diagnosis, or prescribed drugs, add 2-3 safe, relevant supportive care tips in ${targetLanguage}. Never contradict a doctor's written restriction.`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash-lite',
      contents: [
        { inlineData: { mimeType, data } },
        { text: prompt },
      ],
      config: {
        responseMimeType: 'application/json',
        responseSchema: RESPONSE_SCHEMA,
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
