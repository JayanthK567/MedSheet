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
1. DO NOT MISS ANY MEDICATION USAGE DETAILS:
   - Include the dosage form in "name" if written (e.g., Tab., Cap., Syp., Drops, Ointment, Gel, Inj., Inhaler).
   - Capture exact "dosage" (e.g., "1 tablet", "1/2 tablet", "5 ml", "2 drops in left eye", "apply thin layer").
   - Specify "route" clearly (e.g., "Oral", "Topical - apply on affected area", "Ophthalmic - left eye", "Inhalation").
   - Expand shorthand in "frequency" while preserving exact numeric patterns (e.g., "1-0-1 (Twice daily)", "0-0-1 (Once at night)", "QID (4 times daily)", "SOS (As needed)").
   - Preserve exact meal/timing qualifiers in "foodInstruction" (e.g., "30 mins before breakfast", "Empty stomach", "After food", "With meals", "Not applicable").
   - In "usageDetails", include EVERY single extra instruction written next to, above, or below the medicine (such as tapering schedules, SOS triggers like "if fever > 100°F", max daily limits, "dissolve in water", "shake well", "do not crush", storage notes) PLUS any handwriting ambiguity explanation. Never omit or summarize away written dosage instructions.
2. CONDITIONAL CLOSEST SOUND-ALIKE MEDICATION ("similarMedication"):
   - If "confidenceScore" is 80 or higher (surety is high enough), ALWAYS set "similarMedication" to "" (empty string).
   - If "confidenceScore" is below 80, check whether there is a real, clinically plausible sound-alike or look-alike medication that closely matches the handwritten letters/phonetics AND the patient's condition. If there is a close match, write only that medication's name (and dosage form/strength if evident, e.g., "Tab. Cetirizine (10 mg)").
   - If "confidenceScore" is below 80 and NO real medication closely matches the handwriting, ALWAYS set "similarMedication" to "" (empty string). Never force or invent a weak match.
3. SEPARATE SUGGESTED TESTS / INVESTIGATIONS:
   - Extract all laboratory tests, blood tests, scans, X-rays, or diagnostic investigations written on the slip (often under "Adv:", "Investigations:", "Ix:", "Tests:", or margin notes) into "suggestedTests".
   - Include any prep or timing notes (e.g., "Fasting", "Before review") in "details" and an integer "confidenceScore" (0-100). If none are written, return [].
4. SEPARATE PATIENT MEDICATION HISTORY:
   - Put prior or ongoing medications listed under "Past History", "Previous Rx", "Previous Investigations & Rx", or marked "On ..." into "medicationHistory" as clear strings. Put only newly prescribed medications into "medications".
5. DO NOT CONTRADICT THE DOCTOR'S WRITTEN SUGGESTIONS:
   - First extract every piece of advice, diet instruction, activity restriction, or precaution written by the doctor on the prescription into "generalAdvice".
   - Then, ONLY if it does not conflict with anything the doctor wrote, the patient's diagnosis, or prescribed drugs, add 2-3 safe, relevant supportive care tips (e.g., "Inhale warm steam frequently" for cold/congestion).
   - CRITICAL: Never generate a suggestion that contradicts a doctor's written restriction (for example, do NOT suggest "drink plenty of fluids" if the prescription notes fluid restriction, heart failure, or renal fluid limits; do NOT suggest exercises if bed rest is advised).
6. DIAGNOSIS, OVERALL DURATION & CONFIDENCE:
   - Summarize the diagnosis in 1-2 plain-English sentences in "diagnosisSummary".
   - Extract "overallDuration" if an overall course or follow-up period is written (else "Not specified").
   - Set "commonUse" to what each prescribed medicine is usually used for in plain language.
   - Set "confidenceScore" (0-100) honestly based on legibility (90-100 clear, 50-79 partially unclear, <50 heavily smudged/ambiguous).`;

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
