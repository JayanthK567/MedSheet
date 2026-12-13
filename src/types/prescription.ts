import { z } from 'zod';

export const MedicationSchema = z.object({
  name: z.string().min(1),
  dosage: z.string(),
  frequency: z.string(),
  timing: z.array(z.string()),
  foodInstruction: z.enum(['Before food', 'After food', 'With food', 'Anytime']),
  duration: z.string(),
  commonUse: z.string(),
  notes: z.string(),
  confidenceScore: z.number().min(0).max(100),
});

export const PrescriptionSchema = z.object({
  patientName: z.string(),
  doctorOrHospital: z.string(),
  date: z.string(),
  diagnosis: z.string(),
  diagnosisSummary: z.string(),
  medications: z.array(MedicationSchema),
  generalAdvice: z.array(z.string()),
});

export type Medication = z.infer<typeof MedicationSchema>;
export type PrescriptionData = z.infer<typeof PrescriptionSchema>;

export const SAMPLE_PRESCRIPTION: PrescriptionData = {
  patientName: 'R. Sharma',
  doctorOrHospital: 'City General Hospital - Outpatient Dept.',
  date: '2026-12-13',
  diagnosis: 'Acute Upper Respiratory Tract Infection',
  diagnosisSummary:
    'A short-term viral or bacterial infection affecting the nose, throat, and airways, commonly causing fever, sore throat, and nasal congestion.',
  medications: [
    {
      name: 'Amoxicillin + Clavulanic Acid (625 mg)',
      dosage: '1 tablet',
      frequency: 'Twice daily (BD)',
      timing: ['Morning (8:00 AM)', 'Night (8:00 PM)'],
      foodInstruction: 'After food',
      duration: '5 days',
      commonUse: 'Broad-spectrum antibiotic used to treat bacterial infections.',
      notes: 'Complete the full antibiotic course even if symptoms improve.',
      confidenceScore: 96,
    },
    {
      name: 'Paracetamol (650 mg)',
      dosage: '1 tablet',
      frequency: 'Every 6-8 hours if fever > 100°F (SOS)',
      timing: ['As needed'],
      foodInstruction: 'After food',
      duration: '3 days',
      commonUse: 'Reduces fever and relieves mild-to-moderate body aches or headache.',
      notes: 'Do not exceed 4 tablets in 24 hours.',
      confidenceScore: 92,
    },
    {
      name: 'Levocetirizine (5 mg)',
      dosage: '1 tablet',
      frequency: 'Once daily (OD)',
      timing: ['Night (9:00 PM)'],
      foodInstruction: 'Anytime',
      duration: '5 days',
      commonUse: 'Antihistamine used to relieve sneezing, runny nose, and allergy symptoms.',
      notes: 'Verify strength on strip; handwriting is faint between 5 mg and 10 mg.',
      confidenceScore: 42,
    },
  ],
  generalAdvice: [
    'Drink at least 2.5 liters of warm water daily.',
    'Steam inhalation twice a day for nasal congestion.',
    'Follow up after 5 days if fever persists.',
  ],
};
