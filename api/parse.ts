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

    const prompt = `You are a clinical pharmacist assistant translating a handwritten hospital prescription into complete, accurate, patient-friendly instructions.

Strict Rules:
1. OFFICIAL MEDICATION SPELLING WHEN SURETY IS HIGH:
   - When "confidenceScore" is 80 or higher (you clearly recognize the drug), DO NOT copy sloppy, misspelled, or abbreviated handwriting verbatim—write the accurate, official pharmaceutical spelling of the medication (generic or brand name as prescribed, keeping the dosage form prefix like Tab., Cap., Syp., Drops, Ointment, Inj. and exact strength, e.g., "Tab. Amoxicillin + Clavulanic Acid (625 mg)" instead of "Amoxyclav 625", or "Tab. Paracetamol (650 mg)" instead of "Paracetmol 650").
   - When "confidenceScore" is below 80, write your closest legible reading in "name" without guessing an official name with false certainty.
2. CONDITIONAL CLOSEST SOUND-ALIKE MEDICATION ("similarMedication"):
   - If "confidenceScore" is 80 or higher, ALWAYS set "similarMedication" to "" (empty string).
   - If "confidenceScore" is below 80, check whether there is a real, clinically plausible sound-alike or look-alike medication that closely matches the handwriting AND the patient's condition. If there is a close match, write that official medication name; if nothing is close, ALWAYS set "similarMedication" to "".
3. DO NOT MISS ANY MEDICATION USAGE DETAILS:
   - Capture exact "dosage" (e.g., "1 tablet", "1/2 tablet", "5 ml", "2 drops in left eye").
   - Specify "route" clearly (e.g., "Oral", "Topical - apply on affected area", "Ophthalmic - left eye", "Inhalation").
   - Expand shorthand in "frequency" while preserving exact numeric patterns (e.g., "1-0-1 (Twice daily)", "0-0-1 (Once at night)", "SOS (As needed)").
   - Preserve exact meal/timing qualifiers in "foodInstruction" (e.g., "30 mins before breakfast", "Empty stomach", "After food", "With meals", "Not applicable").
   - In "usageDetails", include EVERY extra instruction written next to, above, or below the medicine (tapering schedules, SOS triggers, max daily limits, "do not crush", "shake well") PLUS any handwriting ambiguity explanation.
4. PATIENT STATS & VITALS ("patientStats"):
   - Extract all patient measurements and clinical vitals recorded anywhere on the slip—such as SpO2 / O2 saturation, Weight, Height, BMI, Temperature (Temp), Blood Pressure (BP), Pulse / Heart Rate (PR/HR), Respiratory Rate (RR), or Blood Sugar (GRBS/RBS)—as { "label", "value" } pairs with units (e.g., { "label": "SpO2 (Oxygen)", "value": "98%" }, { "label": "Weight", "value": "68 kg" }, { "label": "Temperature", "value": "100.4°F" }, { "label": "Blood Pressure (BP)", "value": "110/80 mmHg" }).
   - If no vitals or stats are written on the slip, return [].
5. SEPARATE SUGGESTED TESTS / INVESTIGATIONS:
   - Extract all lab tests, blood tests, scans, X-rays, or diagnostic investigations written on the slip into "suggestedTests" with "name", "details", and "confidenceScore" (0-100). If none, return [].
6. SEPARATE PATIENT MEDICATION HISTORY:
   - Put prior or ongoing medications listed under "Past History", "Previous Rx", or marked "On ..." into "medicationHistory" as clear strings. Put only newly prescribed medications into "medications".
7. DO NOT CONTRADICT THE DOCTOR'S WRITTEN SUGGESTIONS:
   - First extract every piece of advice, diet instruction, or restriction written by the doctor into "generalAdvice".
   - Then, ONLY if it does not conflict with anything the doctor wrote, the diagnosis, or prescribed drugs, add 2-3 safe, relevant supportive care tips (e.g., "Inhale warm steam frequently" for cold/congestion). Never contradict a doctor's written restriction.
8. DIAGNOSIS & OVERALL DURATION:
   - Summarize the diagnosis in 1-2 plain-English sentences in "diagnosisSummary".
   - Extract "overallDuration" if an overall course or follow-up period is written (else "Not specified").
   - Set "commonUse" to what each prescribed medicine is usually used for in plain language.`;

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
