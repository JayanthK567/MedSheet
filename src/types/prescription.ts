import { z } from 'zod';

export const MedicationSchema = z.object({
  name: z.string().min(1),
  dosage: z.string(),
  frequency: z.string(),
  timing: z.array(z.string()),
  foodInstruction: z.enum(['Before food', 'After food', 'With food', 'Anytime']),
  duration: z.string(),
  notes: z.string(),
  confidence: z.enum(['high', 'uncertain']),
});

export const PrescriptionSchema = z.object({
  patientName: z.string(),
  doctorOrHospital: z.string(),
  date: z.string(),
  diagnosis: z.string(),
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
  medications: [
    {
      name: 'Amoxicillin + Clavulanic Acid (625 mg)',
      dosage: '1 tablet',
      frequency: 'Twice daily (BD)',
      timing: ['Morning (8:00 AM)', 'Night (8:00 PM)'],
      foodInstruction: 'After food',
      duration: '5 days',
      notes: 'Complete the full antibiotic course even if symptoms improve.',
      confidence: 'high',
    },
    {
      name: 'Paracetamol (650 mg)',
      dosage: '1 tablet',
      frequency: 'Every 6-8 hours if fever > 100°F (SOS)',
      timing: ['As needed'],
      foodInstruction: 'After food',
      duration: '3 days',
      notes: 'Do not exceed 4 tablets in 24 hours.',
      confidence: 'high',
    },
    {
      name: 'Levocetirizine (5 mg)',
      dosage: '1 tablet',
      frequency: 'Once daily (OD)',
      timing: ['Night (9:00 PM)'],
      foodInstruction: 'Anytime',
      duration: '5 days',
      notes: 'Verify strength on strip; handwriting unclear between 5 mg and 10 mg.',
      confidence: 'uncertain',
    },
  ],
  generalAdvice: [
    'Drink at least 2.5 liters of warm water daily.',
    'Steam inhalation twice a day for nasal congestion.',
    'Follow up after 5 days if fever persists.',
  ],
};
