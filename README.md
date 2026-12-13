# MedSheet

Turn messy handwritten hospital prescriptions into clear, multilingual, printable patient instruction sheets.

![MedSheet Upload Screen](screenshots/01-upload-home.png)

---

## Overview

Handwritten hospital prescriptions frequently combine medical shorthand (`OD`, `BD`, `TID`, `HS`, `SOS`, `1-0-1`), faint drug spellings, prior medication history, lab test orders, and vital signs on a single crowded slip. Patients and caregivers often leave the clinic unsure of exact meal timings, drug purposes, or which medicines are new versus previously taken.

**MedSheet** uses multimodal vision extraction (`gemini-3.5-flash-lite`) paired with strict Zod schema validation to translate prescription photos into an editable, plain-language instruction sheet—and exports a print-ready A4 PDF without storing sensitive patient records in a database.

---

## Features

### 1. Drag-and-Drop Upload & Instant Sample Mode
* Upload photos via click, mobile camera capture, or drag-and-drop (`JPG`, `PNG`, `WebP`).
* Client-side canvas compression automatically downscales large phone photos to JPEG before upload so requests stay fast and well within serverless payload limits.
* Includes a **Try Sample Data** workflow to preview and test instruction sheets immediately.

![Upload Zone and Language Selector](screenshots/01-upload-home.png)

---

### 2. Plain-English Diagnosis Summary & Overall Treatment Duration
* Extracts patient name, hospital/doctor metadata, visit date, primary diagnosis, and overall treatment/follow-up duration.
* Translates clinical diagnosis terms into a 1–2 sentence plain-English **Diagnosis Summary** so patients understand what condition is being treated.

![Diagnosis Summary and Metadata](screenshots/02-diagnosis-summary.png)

---

### 3. Structured Medication Schedule & Complete Usage Details
* **Official Spelling Normalization:** When legibility surety is high (`>= 80%`), sloppy or abbreviated drug handwriting is normalized to its official pharmaceutical spelling (keeping dosage form prefixes like `Tab.`, `Cap.`, `Syp.`, `Drops`, `Ointment`, `Inj.` and strengths).
* **Plain-Language Drug Purpose:** Every medication includes a **Usually Used For** summary explaining its clinical role.
* **Zero-Omission Usage Breakdown:** Captures **Dosage**, **How to Take / Route**, **Frequency** (expanding shorthand while keeping numeric patterns like `1-0-1`), **Meal / Timing**, **Duration**, **Daily Slots**, and **Complete Usage Details & Notes** (tapering schedules, `SOS` triggers, maximum daily limits, and precautions).

![Prescribed Medications Schedule](screenshots/03-medications-schedule.png)

---

### 4. Legibility Confidence Scores & Conditional Sound-Alike Suggestions
* Every extracted medication and test displays a color-coded legibility score (`% sure`):
  * **Green (`>= 80% sure`):** Clear handwriting.
  * **Amber (`50%–79% sure`):** Partially unclear—verify details.
  * **Rose (`< 50% sure`):** Heavily smudged or ambiguous—requires pharmacist verification.
* **Smart Sound-Alike Detection:** When confidence drops below `80%` and a real, clinically plausible sound-alike/look-alike drug closely matches the handwriting and diagnosis, MedSheet surfaces a **Closest sound-alike** suggestion with a one-click **Use instead** button. When surety is high (`>= 80%`) or nothing closely matches, the suggestion stays completely hidden to avoid false confusion.

![Confidence Score and Sound-Alike Suggestion](screenshots/04-confidence-soundalike.png)

---

### 5. 12-Language Support & Live Translation
* Generate sheets directly or switch languages live after scanning across **12 languages**:
  * English, Hindi (हिन्दी), Telugu (తెలుగు), Tamil (தமிழ்), Kannada (ಕನ್ನಡ), Malayalam (മലയാളം), Marathi (मराठी), Bengali (বাংলা), Gujarati (ગુજરાતી), Urdu (اردو), Spanish (Español), and Arabic (العربية).
* Translates all section headings, field labels (`Usually Used For`, `Frequency`, `Meal / Timing`, etc.), badges, and instructions—with automatic right-to-left (`RTL`) layout support for Arabic and Urdu—while keeping official medication and lab test names in English so pharmacists and diagnostic labs can read them accurately.

![Multi-Language Output](screenshots/05-multilanguage-output.png)

---

### 6. Separated Clinical Sections (Vitals, Tests, Advice & History)
* **Patient Vitals & Stats:** Extracts recorded clinical measurements (`SpO2`, `Temperature`, `Weight`, `Blood Pressure`, `Pulse`, `Blood Sugar`) into a dedicated vitals grid.
* **Doctor Advice & Supportive Suggestions:** Preserves every written doctor instruction and appends aligned, non-contradicting home-care tips (for example, warm steam inhalation for nasal congestion—never conflicting with written fluid or activity restrictions).
* **Suggested Tests & Investigations:** Separates ordered blood tests, X-rays, and scans along with fasting or preparation notes.
* **Patient Medication History (Previous / Ongoing):** Isolates drugs listed under *Past History* or *Previous Rx* in a reference-only card so patients never confuse old medications with newly prescribed doses.

![Vitals, Suggested Tests, Advice, and Medication History](screenshots/06-vitals-tests-history.png)

---

### 7. Inline Editing & Overflow-Safe A4 PDF Export
* Every extracted field is editable directly on the instruction sheet before exporting.
* Clicking **Download PDF** prints the exact UI layout in A4 format using dedicated `@media print` rules that convert form inputs into word-wrapped text blocks (preventing horizontal or vertical text clipping) and automatically hide interactive controls (**New Scan**, **Download PDF**, language selector, and swap buttons).

![Printable A4 PDF Output](screenshots/07-printable-pdf-output.png)

---

## Tech Stack

* **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, Lucide React
* **Validation:** Zod (runtime schema enforcement for structured AI responses)
* **AI & Serverless Backend:** Vercel Serverless Functions (`api/parse.ts`), Google GenAI SDK (`@google/genai`) with `gemini-3.5-flash-lite`
* **PDF Export:** Native browser `@media print` A4 layout engine

---

## Project Structure

    MedSheet/
    ├── api/
    │   └── parse.ts                  # Vercel serverless endpoint calling Gemini 3.5 Flash-Lite
    ├── public/
    │   ├── favicon.svg
    │   └── icons.svg
    ├── screenshots/                  # Feature screenshots referenced in this README
    │   ├── 01-upload-home.png
    │   ├── 02-diagnosis-summary.png
    │   ├── 03-medications-schedule.png
    │   ├── 04-confidence-soundalike.png
    │   ├── 05-multilanguage-output.png
    │   ├── 06-vitals-tests-history.png
    │   └── 07-printable-pdf-output.png
    ├── src/
    │   ├── components/
    │   │   ├── InstructionSheet.tsx  # Editable instruction sheet, print-safe fields & PDF export
    │   │   └── UploadZone.tsx        # Drag-and-drop / file picker & sample data loader
    │   ├── i18n/
    │   │   └── labels.ts             # Localized UI headings, field labels & badges (12 languages)
    │   ├── services/
    │   │   └── parsePrescription.ts  # Client-side image compression & API client
    │   ├── types/
    │   │   └── prescription.ts       # Zod schemas, TypeScript interfaces & sample data
    │   ├── App.tsx                   # Main state management & live language switching
    │   └── main.tsx                  # React entry point
    ├── index.html                    # Tailwind CSS v4 CDN & A4 @media print rules
    ├── package.json
    ├── tsconfig.json
    └── vite.config.ts

---

## Getting Started

### Prerequisites
* Node.js 18+
* A Gemini API key from Google AI Studio

### Local Development

1. Clone the repository and install dependencies:

       git clone https://github.com/JayanthK567/MedSheet.git
       cd MedSheet
       npm install

2. Create a `.env.local` file in the project root:

       GEMINI_API_KEY=your_gemini_api_key_here

3. Start the local development server with Vercel serverless function support:

       npx vercel dev

   *(If you run `npm run dev`, the Vite UI will load with **Try Sample Data**, while `/api/parse` requires `npx vercel dev` or a deployed Vercel environment.)*

### Deploying to Vercel

1. Push your repository to GitHub and import the project into **Vercel**.
2. Open **Project Settings -> Environment Variables** and add:
   * **Type:** `Secret`
   * **Key:** `GEMINI_API_KEY`
   * **Value:** Your Gemini API key
3. Trigger a deployment. Because `GEMINI_API_KEY` is read exclusively inside `api/parse.ts` on the server, your API key is never exposed in the client browser bundle.

---

## Privacy & Medical Disclaimer

* **Stateless Processing:** MedSheet processes prescription images transiently in memory and does not store patient photos, names, or medical records in any database.
* **Medical Disclaimer:** MedSheet is an assistive readability tool and is not a substitute for professional medical advice, diagnosis, or dispensing verification. Always confirm unclear dosages, drug names, or test instructions with your prescribing doctor or a licensed pharmacist.
