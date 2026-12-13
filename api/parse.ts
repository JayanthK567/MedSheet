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
          rawTranscription: { type: Type.STRING },
          lasaCandidates: { type: Type.ARRAY, items: { type: Type.STRING } },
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
          'rawTranscription',
          'lasaCandidates',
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
    const { data, mimeType, language, prescription } = (await request.json()) as {
      data?: string;
      mimeType?: string;
      language?: string;
      prescription?: unknown;
    };

    const targetLanguage = language?.trim() || 'English';
    const ai = new GoogleGenAI({ apiKey });

    if (prescription) {
      const translatePrompt = `You are a clinical pharmacist assistant translating an existing structured medication instruction sheet into ${targetLanguage}.

Rules:
1. Translate all patient-facing explanations, instructions, and notes into natural, clear ${targetLanguage}:
   - "diagnosis", "diagnosisSummary", "overallDuration"
   - "patientStats[].label"
   - "medications[].commonUse", "dosage", "route", "frequency", "timing", "foodInstruction", "duration", "usageDetails"
   - "suggestedTests[].details"
   - "medicationHistory"
   - "generalAdvice"
2. Keep "rawTranscription", official medication names ("medications[].name", "medications[].similarMedication", "medications[].lasaCandidates"), and diagnostic test names ("suggestedTests[].name") in English so pharmacists and labs can read them accurately.
3. Preserve all numeric values, dosages, dates, and "confidenceScore" numbers unchanged.`;

      const response = await ai.models.generateContent({
        model: 'gemini-3.5-flash-lite',
        contents: [
          { text: translatePrompt },
          { text: JSON.stringify(prescription) },
        ],
        config: {
          temperature: 0.1,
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

    if (!data || !mimeType) {
      return Response.json(
        { error: 'Missing image payload.' },
        { status: 400 }
      );
    }

    const prompt = `You are a cautious clinical pharmacist auditing a handwritten hospital prescription. Your top priority is patient safety: NEVER inflate confidence on messy handwriting, NEVER hallucinate a diagnosis that is not written on the slip, and ALWAYS cross-check Look-Alike / Sound-Alike (LASA) medications before deciding.

Output Language Rule:
- Write all patient-facing fields ("diagnosis", "diagnosisSummary", "overallDuration", "patientStats[].label", "medications[].commonUse", "dosage", "route", "frequency", "timing", "foodInstruction", "duration", "usageDetails", "suggestedTests[].details", "medicationHistory", and "generalAdvice") in clear, natural ${targetLanguage}.
- Keep "rawTranscription", official medication names ("medications[].name", "medications[].similarMedication", "medications[].lasaCandidates"), and test names ("suggestedTests[].name") in English so pharmacists and labs can read them accurately.

Strict Clinical & Anti-Hallucination Rules:

1. ZERO DIAGNOSIS HALLUCINATION ("diagnosis" & "diagnosisSummary"):
   - Check ONLY the text literally written on the prescription under Complaints (C/O), Diagnosis (Dx), Impression, or clinical notes.
   - If NO diagnosis, disease, or symptom is written on the slip, set "diagnosis" to "Not written on prescription" (translated into ${targetLanguage}) and set "diagnosisSummary" to "No diagnosis or medical condition was written on this prescription." (translated into ${targetLanguage}).
   - STRICTLY FORBIDDEN: Never guess, infer, or invent a disease or condition based on the prescribed medications (for example, if antibiotics or painkillers are prescribed with no diagnosis written, do NOT guess "respiratory infection" or "fever").
   - If only raw symptoms or clinical abbreviations ARE written (e.g., "LBA", "URI", "Cough x 3d"), explain ONLY those exact written words in plain ${targetLanguage} without adding unverified causes or complications.

2. STEP-BY-STEP STROKE TRANSCRIPTION & LASA DOUBLE-CHECK (BEFORE SCORING):
   - First, fill "rawTranscription" with the literal characters visible on the slip, marking ANY smeared, rushed, or ambiguous letters/digits with [?] (e.g., "Tab. Azith[?] 500" or "Cap. Pant[?] 40").
   - Second, perform a thorough Look-Alike / Sound-Alike (LASA) audit in "lasaCandidates": inspect initial letters, ascenders (l, t, h, b, d), descenders (g, y, p, q), word length, dosage strength, and dosage form against real clinical drugs (such as Cefixime vs. Cefuroxime, Azithromycin vs. Erythromycin, Amoxicillin vs. Ampicillin, Pantoprazole vs. Rabeprazole/Omeprazole, Levocetirizine vs. Cetirizine, Tramadol vs. Trazodone, Pregabalin vs. Gabapentin, Atorvastatin vs. Rosuvastatin, Amlodipine vs. Atenolol, Losartan vs. Telmisartan, Clonazepam vs. Clobazam, Prednisolone vs. Methylprednisolone, Metformin vs. Metronidazole). List all plausible matching real medications in "lasaCandidates".

3. CALIBRATED CONFIDENCE SCORING ("confidenceScore" 0-100):
   - 90–100: Typed/printed text or unmistakable, crisp letters where EVERY character and strength digit is completely legible with only 1 possible medication match.
   - 75–89: Mostly clear handwriting where 1–2 trailing letters are rushed, but the stem, strength, and form leave only one plausible drug.
   - 50–74: Partially illegible cursive, missing middle letters, or unclear strength where 2 or more LASA medications could fit the strokes.
   - 0–49: Heavily smudged, clipped, or low-certainty guesswork.
   - MANDATORY CEILING: If "rawTranscription" contains ANY [?] marker, OR if "lasaCandidates" has 2 or more plausible medications, "confidenceScore" MUST be 74 or lower. Never assign 80+ when any part of the drug name or strength is ambiguous.

4. OFFICIAL SPELLING VS. CONDITIONAL SOUND-ALIKE:
   - If "confidenceScore" >= 80: Normalize "name" to the accurate official pharmaceutical spelling (keeping form prefix like Tab., Cap., Syp., Drops, Ointment, Inj. and strength) and set "similarMedication" to "".
   - If "confidenceScore" < 80: Put your best reading in "name" (do not mask uncertainty), and if "lasaCandidates" contains a close runner-up sound-alike/look-alike drug, put that runner-up in "similarMedication" (and list the other candidates in "usageDetails"). If no real medication closely matches, set "similarMedication" to "".

5. COMPLETE MEDICATION USAGE DETAILS:
   - Capture exact "dosage", "route", "frequency" (expanding shorthand while preserving patterns like 1-0-1), exact "foodInstruction" qualifiers, and EVERY written instruction in "usageDetails" (tapering schedules, SOS triggers, max daily limits, "do not crush", "shake well", plus specific handwriting ambiguity notes).

6. PATIENT STATS, TESTS, HISTORY & NON-CONTRADICTING ADVICE:
   - Extract recorded vitals (SpO2/O2, Weight, Height, Temp, BP, Pulse, RR, Blood Sugar) into "patientStats" ([] if none).
   - Extract ordered lab tests, blood tests, scans, or X-rays into "suggestedTests" with calibrated "confidenceScore" ([] if none).
   - Put prior/ongoing medications ("Past History", "Previous Rx", "On ...") into "medicationHistory" ([] if none).
   - In "generalAdvice", extract all written doctor instructions first. Add 2–3 supportive care tips ONLY if a diagnosis or symptom was explicitly written on the slip AND the tips do not contradict any doctor restriction.`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash-lite',
      contents: [
        { inlineData: { mimeType, data } },
        { text: prompt },
      ],
      config: {
        temperature: 0.1,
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
