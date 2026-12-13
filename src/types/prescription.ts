import { z } from 'zod';

export const SUPPORTED_LANGUAGES = [
  'English',
  'Hindi (हिन्दी)',
  'Telugu (తెలుగు)',
  'Tamil (தமிழ்)',
  'Kannada (ಕನ್ನಡ)',
  'Malayalam (മലയാളം)',
  'Marathi (मराठी)',
  'Bengali (বাংলা)',
  'Gujarati (ગુજરાતી)',
  'Urdu (اردو)',
  'Spanish (Español)',
  'Arabic (العربية)',
] as const;

export type OutputLanguage = (typeof SUPPORTED_LANGUAGES)[number];

export const PatientStatSchema = z.object({
  label: z.string().min(1),
  value: z.string().min(1),
});

export const MedicationSchema = z.object({
  rawTranscription: z.string(),
  lasaCandidates: z.array(z.string()),
  name: z.string().min(1),
  similarMedication: z.string(),
  dosage: z.string(),
  route: z.string(),
  frequency: z.string(),
  timing: z.array(z.string()),
  foodInstruction: z.string(),
  duration: z.string(),
  commonUse: z.string(),
  usageDetails: z.string(),
  confidenceScore: z.number().min(0).max(100),
});

export const SuggestedTestSchema = z.object({
  name: z.string().min(1),
  details: z.string(),
  confidenceScore: z.number().min(0).max(100),
});

export const PrescriptionSchema = z.object({
  patientName: z.string(),
  doctorOrHospital: z.string(),
  date: z.string(),
  diagnosis: z.string(),
  diagnosisSummary: z.string(),
  overallDuration: z.string(),
  patientStats: z.array(PatientStatSchema),
  medicationHistory: z.array(z.string()),
  medications: z.array(MedicationSchema),
  suggestedTests: z.array(SuggestedTestSchema),
  generalAdvice: z.array(z.string()),
});

export type PatientStat = z.infer<typeof PatientStatSchema>;
export type Medication = z.infer<typeof MedicationSchema>;
export type SuggestedTest = z.infer<typeof SuggestedTestSchema>;
export type PrescriptionData = z.infer<typeof PrescriptionSchema>;

export const SAMPLE_PRESCRIPTION: PrescriptionData = {
  patientName: 'R. Sharma',
  doctorOrHospital: 'City General Hospital - Outpatient Dept.',
  date: '2026-12-13',
  diagnosis: 'Acute Upper Respiratory Tract Infection (Common Cold)',
  diagnosisSummary:
    'A short-term viral or bacterial infection affecting the nose, throat, and airways, commonly causing fever, sore throat, and nasal congestion.',
  overallDuration: '5 days (review with test reports if fever persists)',
  patientStats: [
    { label: 'SpO2 (Oxygen)', value: '98%' },
    { label: 'Temperature', value: '100.4°F' },
    { label: 'Weight', value: '68 kg' },
    { label: 'Blood Pressure (BP)', value: '118/76 mmHg' },
  ],
  medicationHistory: [
    'Cetirizine 10 mg (taken occasionally for seasonal allergies)',
    'Pantoprazole 40 mg (prior gastritis course completed last month)',
  ],
  medications: [
    {
      rawTranscription: 'Tab. Amoxyclav 625',
      lasaCandidates: ['Amoxicillin + Clavulanic Acid 625 mg'],
      name: 'Tab. Amoxicillin + Clavulanic Acid (625 mg)',
      similarMedication: '',
      dosage: '1 tablet',
      route: 'Oral (swallow whole with water)',
      frequency: 'Twice daily (1-0-1 / BD)',
      timing: ['Morning (8:00 AM)', 'Night (8:00 PM)'],
      foodInstruction: 'Immediately after food',
      duration: '5 days',
      commonUse: 'Broad-spectrum antibiotic used to treat bacterial infections.',
      usageDetails:
        'Swallow whole—do not crush or chew. Complete the full 5-day course even if symptoms improve early.',
      confidenceScore: 95,
    },
    {
      rawTranscription: 'Tab. Paracetamol 650',
      lasaCandidates: ['Paracetamol 650 mg'],
      name: 'Tab. Paracetamol (650 mg)',
      similarMedication: '',
      dosage: '1 tablet',
      route: 'Oral',
      frequency: 'Every 6–8 hours if fever > 100°F (SOS)',
      timing: ['As needed for fever/pain'],
      foodInstruction: 'After food',
      duration: '3 days',
      commonUse: 'Reduces fever and relieves mild-to-moderate body aches or headache.',
      usageDetails:
        'Take only when temperature exceeds 100°F or for body ache. Leave at least 6 hours between doses; maximum 4 tablets in 24 hours.',
      confidenceScore: 93,
    },
    {
      rawTranscription: 'Tab. Levocet[?] [5/10?]',
      lasaCandidates: [
        'Tab. Levocetirizine (5 mg)',
        'Tab. Cetirizine (10 mg)',
        'Tab. Loratadine (10 mg)',
      ],
      name: 'Tab. Levocetirizine (5 mg)',
      similarMedication: 'Tab. Cetirizine (10 mg)',
      dosage: '1 tablet',
      route: 'Oral',
      frequency: 'Once daily at bedtime (0-0-1 / HS)',
      timing: ['Night (9:00 PM)'],
      foodInstruction: 'Before or after food',
      duration: '5 days',
      commonUse: 'Antihistamine used to relieve sneezing, runny nose, and allergy symptoms.',
      usageDetails:
        'May cause mild drowsiness; take at bedtime. Verify strength on strip as handwriting is faint between 5 mg and 10 mg.',
      confidenceScore: 48,
    },
  ],
  suggestedTests: [
    {
      name: 'Complete Blood Count (CBC)',
      details: 'No fasting required; bring report on follow-up visit.',
      confidenceScore: 94,
    },
    {
      name: 'Chest X-Ray (PA View)',
      details: 'Recommended if cough or fever continues beyond 3 days.',
      confidenceScore: 81,
    },
  ],
  generalAdvice: [
    'Inhale warm steam frequently (2–3 times a day) to ease nasal and sinus congestion.',
    'Drink plenty of warm water, soups, or herbal fluids to stay hydrated and soothe your throat.',
    'Get adequate rest and avoid cold drinks or dusty environments until symptoms clear.',
  ],
};
