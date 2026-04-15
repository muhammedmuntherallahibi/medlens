import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export interface AnalysisResult {
  summary: string;
  patientContextInfluence: string;
  findings: {
    label: string;
    value: string;
    status: 'normal' | 'warning' | 'critical';
    explanation: string;
    significance: string;
    implications: string;
    resourceLink?: string;
  }[];
  recommendations: string[];
  doctorQuestions: string[];
  interactions: {
    type: 'drug-drug' | 'drug-food' | 'condition-drug';
    item: string;
    severity: 'low' | 'medium' | 'high';
    explanation: string;
  }[];
}

export async function analyzeMedicalReport(fileData: string, mimeType: string, medicalConditions?: string, language: 'ar' | 'en' = 'ar'): Promise<AnalysisResult> {
  const prompt = `You are a world-class medical document specialist and handwriting deciphering expert. Your primary goal is to perform a "Super-Level OCR" on this medical document.

  LANGUAGE: The output MUST be in ${language === 'ar' ? 'Arabic' : 'English'}. 
  If English is selected, ensure professional medical terminology (e.g., using terms like 'Biomarkers', 'Pathophysiological', 'Prognosis', 'Etiology') and clear, concise explanations. Avoid generic phrasing. The tone should be clinical yet accessible.

  ${medicalConditions ? `PATIENT CONTEXT: The patient has reported the following medical conditions: "${medicalConditions}". Use this context to prioritize findings and provide more tailored recommendations and safety warnings.` : ''}

  HANDWRITING DECIPHERING PROTOCOL (MAXIMUM PRECISION):
  - Messy Handwriting: Use advanced pattern recognition and medical context (e.g., if a word starts with 'H' and is in a blood test, it's likely 'Hemoglobin').
  - Medical Scripts: Recognize common medical abbreviations and shorthand used by doctors globally (e.g., q.d., b.i.d., p.r.n., stat).
  - Contextual Cross-Referencing: If a value is unclear, look at surrounding values and the document type to infer the most probable medical term.
  - High Fidelity: Capture every detail, even the smallest handwritten notes in the margins.
  - Multi-lingual Support: Correctly identify medical terms in both English and Arabic, but output the analysis in ${language === 'ar' ? 'Arabic' : 'English'}.

  ANALYSIS STEPS:
  1. CONTEXTUAL SCAN: Identify document type and clinical setting.
  2. SUPER-LEVEL OCR: Decipher all text with 99.9% accuracy, prioritizing handwritten notes.
  3. PATIENT CONTEXT INFLUENCE: Explicitly explain how the patient's reported conditions (${medicalConditions || 'none'}) influenced this specific analysis.
  4. SIMPLIFICATION: Translate findings into empathetic, plain ${language === 'ar' ? 'Arabic' : 'English'}.
  5. FINDING DETAILS: For each result, provide 'explanation', 'significance', and 'implications' in ${language === 'ar' ? 'Arabic' : 'English'}.
  6. STATUS IDENTIFICATION: Flag values as 'normal', 'warning', or 'critical'.
  7. MEDICAL RESOURCES: Provide a 'resourceLink' for key tests.
  8. RECOMMENDATIONS: Provide 3-5 actionable health tips in ${language === 'ar' ? 'Arabic' : 'English'}.
  9. DOCTOR QUESTIONS: Generate 3 strategic questions for the next visit.
  10. SAFETY CHECK: Identify specific drug-drug, drug-food, or condition-drug interactions. For each, provide a severity level (low, medium, high) and a clear explanation.

  Return the data as a JSON object matching the AnalysisResult interface.`;

  const response = await ai.models.generateContent({
    model: "gemini-3.1-pro-preview",
    contents: [
      { text: prompt },
      { inlineData: { data: fileData.split(',')[1], mimeType: mimeType } }
    ],
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          summary: { type: Type.STRING },
          patientContextInfluence: { type: Type.STRING },
          findings: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                label: { type: Type.STRING },
                value: { type: Type.STRING },
                status: { type: Type.STRING, enum: ['normal', 'warning', 'critical'] },
                explanation: { type: Type.STRING },
                significance: { type: Type.STRING },
                implications: { type: Type.STRING },
                resourceLink: { type: Type.STRING }
              },
              required: ['label', 'value', 'status', 'explanation', 'significance', 'implications']
            }
          },
          recommendations: { type: Type.ARRAY, items: { type: Type.STRING } },
          doctorQuestions: { type: Type.ARRAY, items: { type: Type.STRING } },
          interactions: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                type: { type: Type.STRING, enum: ['drug-drug', 'drug-food', 'condition-drug'] },
                item: { type: Type.STRING },
                severity: { type: Type.STRING, enum: ['low', 'medium', 'high'] },
                explanation: { type: Type.STRING }
              },
              required: ['type', 'item', 'severity', 'explanation']
            }
          }
        },
        required: ['summary', 'patientContextInfluence', 'findings', 'recommendations', 'doctorQuestions', 'interactions']
      }
    }
  });

  return JSON.parse(response.text);
}
