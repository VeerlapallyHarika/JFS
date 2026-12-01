import type { EmergencyWarningSign } from "@/types";

/**
 * Curated symptom vocabulary used by the assessment input step.
 *
 * In production this list is served by the Spring Boot clinical-rules service
 * so that it can be reviewed and versioned independently of the frontend.
 */
export interface SymptomOption {
  code: string;
  label: string;
  category: "GENERAL" | "RESPIRATORY" | "CARDIAC" | "DIGESTIVE" | "NEUROLOGICAL" | "SKIN" | "MUSCULOSKELETAL" | "MENTAL_HEALTH" | "OTHER";
}

export const SYMPTOM_OPTIONS: SymptomOption[] = [
  { code: "FEVER", label: "Fever", category: "GENERAL" },
  { code: "CHILLS", label: "Chills or shivering", category: "GENERAL" },
  { code: "FATIGUE", label: "Fatigue or low energy", category: "GENERAL" },
  { code: "UNEXPLAINED_WEIGHT_LOSS", label: "Unexplained weight loss", category: "GENERAL" },
  { code: "NIGHT_SWEATS", label: "Night sweats", category: "GENERAL" },
  { code: "COUGH", label: "Cough", category: "RESPIRATORY" },
  { code: "DRY_COUGH", label: "Dry cough", category: "RESPIRATORY" },
  { code: "PHLEGM", label: "Cough with phlegm", category: "RESPIRATORY" },
  { code: "BREATHLESSNESS", label: "Breathlessness", category: "RESPIRATORY" },
  { code: "CHEST_TIGHTNESS", label: "Chest tightness", category: "RESPIRATORY" },
  { code: "SORE_THROAT", label: "Sore throat", category: "RESPIRATORY" },
  { code: "RUNNY_NOSE", label: "Runny or blocked nose", category: "RESPIRATORY" },
  { code: "LOSS_OF_SMELL", label: "Loss of smell or taste", category: "RESPIRATORY" },
  { code: "CHEST_PAIN", label: "Chest pain or pressure", category: "CARDIAC" },
  { code: "PALPITATIONS", label: "Heart palpitations", category: "CARDIAC" },
  { code: "ANKLE_SWELLING", label: "Ankle or leg swelling", category: "CARDIAC" },
  { code: "ABDOMINAL_PAIN", label: "Stomach or abdominal pain", category: "DIGESTIVE" },
  { code: "NAUSEA", label: "Nausea", category: "DIGESTIVE" },
  { code: "VOMITING", label: "Vomiting", category: "DIGESTIVE" },
  { code: "DIARRHOEA", label: "Diarrhoea", category: "DIGESTIVE" },
  { code: "ACID_REFLUX", label: "Heartburn or acid reflux", category: "DIGESTIVE" },
  { code: "LOSS_OF_APPETITE", label: "Loss of appetite", category: "DIGESTIVE" },
  { code: "HEADACHE", label: "Headache", category: "NEUROLOGICAL" },
  { code: "DIZZINESS", label: "Dizziness or vertigo", category: "NEUROLOGICAL" },
  { code: "NUMBNESS", label: "Numbness or tingling", category: "NEUROLOGICAL" },
  { code: "WEAKNESS_ONE_SIDE", label: "Weakness on one side of the body", category: "NEUROLOGICAL" },
  { code: "SPEECH_DIFFICULTY", label: "Difficulty speaking or understanding", category: "NEUROLOGICAL" },
  { code: "BLURRED_VISION", label: "Blurred vision", category: "NEUROLOGICAL" },
  { code: "SEIZURE", label: "Seizure or convulsion", category: "NEUROLOGICAL" },
  { code: "SKIN_RASH", label: "Skin rash", category: "SKIN" },
  { code: "ITCHING", label: "Itching", category: "SKIN" },
  { code: "SKIN_DISCOLOURATION", label: "Skin or eye discolouration", category: "SKIN" },
  { code: "NON_HEALING_WOUND", label: "Wound that is not healing", category: "SKIN" },
  { code: "JOINT_PAIN", label: "Joint pain", category: "MUSCULOSKELETAL" },
  { code: "BACK_PAIN", label: "Back pain", category: "MUSCULOSKELETAL" },
  { code: "MUSCLE_PAIN", label: "Muscle pain or stiffness", category: "MUSCULOSKELETAL" },
  { code: "SWOLLEN_JOINTS", label: "Swollen joints", category: "MUSCULOSKELETAL" },
  { code: "LOW_MOOD", label: "Persistent low mood", category: "MENTAL_HEALTH" },
  { code: "ANXIETY", label: "Anxiety or persistent worry", category: "MENTAL_HEALTH" },
  { code: "SLEEP_PROBLEM", label: "Trouble sleeping", category: "MENTAL_HEALTH" },
  { code: "DIFFICULTY_URINATING", label: "Difficulty urinating", category: "OTHER" },
  { code: "BLOOD_IN_URINE", label: "Blood in urine", category: "OTHER" },
  { code: "FREQUENT_THIRST", label: "Frequent thirst and urination", category: "OTHER" },
  { code: "EAR_PAIN", label: "Ear pain", category: "OTHER" },
  { code: "TOOTH_PAIN", label: "Tooth or jaw pain", category: "OTHER" },
];

/**
 * Emergency warning signs. These are checked at the very start of the
 * assessment flow — before any upload, questionnaire step or model call —
 * so a patient in immediate danger is never delayed by the interface.
 */
export const EMERGENCY_WARNING_SIGNS: EmergencyWarningSign[] = [
  {
    id: "W-01",
    label: "Severe chest pain or pressure",
    description:
      "Chest pain, tightness or pressure, especially with sweating, breathlessness or pain spreading to the arm, neck or jaw.",
  },
  {
    id: "W-02",
    label: "Severe difficulty breathing",
    description:
      "Gasping, unable to speak in full sentences, blue lips, or breathlessness at rest.",
  },
  {
    id: "W-03",
    label: "Signs of stroke",
    description:
      "Sudden facial drooping, weakness on one side, slurred speech, or sudden severe confusion.",
  },
  {
    id: "W-04",
    label: "Uncontrolled bleeding",
    description:
      "Bleeding that does not stop with firm pressure, or bleeding with dizziness and cold clammy skin.",
  },
  {
    id: "W-05",
    label: "Loss of consciousness or severe confusion",
    description:
      "Fainting, unresponsive state, or new severe disorientation.",
  },
  {
    id: "W-06",
    label: "Severe allergic reaction with throat swelling",
    description:
      "Swelling of lips, tongue or throat, difficulty swallowing, or widespread hives after an exposure.",
  },
  {
    id: "W-07",
    label: "Sudden severe headache with stiff neck or rash",
    description:
      "An unusually severe headache, with neck stiffness, fever or a rash that does not fade on pressing.",
  },
  {
    id: "W-08",
    label: "Poisoning or overdose",
    description:
      "Ingestion of medicines, chemicals or substances, with drowsiness, vomiting or breathing changes.",
  },
  {
    id: "W-09",
    label: "Seizure lasting more than a few minutes",
    description:
      "Convulsions that do not stop, or repeated seizures without regaining full awareness.",
  },
  {
    id: "W-10",
    label: "High fever with severe illness in an infant or older adult",
    description:
      "Fever with poor responsiveness, stiff neck, or rapid deterioration in a very young or very old person.",
  },
];

/** Codes that escalate the assessment outcome regardless of other inputs. */
export const HIGH_RISK_SYMPTOM_CODES = new Set([
  "CHEST_PAIN",
  "BREATHLESSNESS",
  "WEAKNESS_ONE_SIDE",
  "SPEECH_DIFFICULTY",
  "SEIZURE",
  "BLOOD_IN_URINE",
]);

/** Symptom combinations that call for prompt professional evaluation. */
export const MODERATE_RISK_SYMPTOM_CODES = new Set([
  "PALPITATIONS",
  "ANKLE_SWELLING",
  "VOMITING",
  "SKIN_DISCOLOURATION",
  "SWOLLEN_JOINTS",
  "NUMBNESS",
  "BLURRED_VISION",
  "FREQUENT_THIRST",
  "UNEXPLAINED_WEIGHT_LOSS",
  "NIGHT_SWEATS",
]);

/** Duration values that shorten the acceptable wait for review. */
export const PROLONGED_DURATION: ReadonlySet<string> = new Set([
  "ONE_TO_FOUR_WEEKS",
  "MORE_THAN_A_MONTH",
]);

/** Specialties used for cross-linking assessment outcomes to discovery. */
export const RECOMMENDED_SPECIALTY_BY_SYMPTOM: Record<string, string> = {
  CHEST_PAIN: "Cardiology",
  PALPITATIONS: "Cardiology",
  ANKLE_SWELLING: "Cardiology",
  BREATHLESSNESS: "Pulmonology",
  COUGH: "Pulmonology",
  DRY_COUGH: "Pulmonology",
  PHLEGM: "Pulmonology",
  CHEST_TIGHTNESS: "Pulmonology",
  ABDOMINAL_PAIN: "Gastroenterology",
  NAUSEA: "Gastroenterology",
  VOMITING: "Gastroenterology",
  DIARRHOEA: "General Medicine",
  ACID_REFLUX: "Gastroenterology",
  LOSS_OF_APPETITE: "General Medicine",
  HEADACHE: "General Medicine",
  DIZZINESS: "General Medicine",
  NUMBNESS: "Neurology",
  WEAKNESS_ONE_SIDE: "Neurology",
  SPEECH_DIFFICULTY: "Neurology",
  BLURRED_VISION: "Ophthalmology",
  SEIZURE: "Neurology",
  SKIN_RASH: "Dermatology",
  ITCHING: "Dermatology",
  SKIN_DISCOLOURATION: "Dermatology",
  NON_HEALING_WOUND: "General Surgery",
  JOINT_PAIN: "Orthopaedics",
  BACK_PAIN: "Orthopaedics",
  MUSCLE_PAIN: "Orthopaedics",
  SWOLLEN_JOINTS: "Rheumatology",
  LOW_MOOD: "Psychiatry",
  ANXIETY: "Psychiatry",
  SLEEP_PROBLEM: "Psychiatry",
  DIFFICULTY_URINATING: "Urology",
  BLOOD_IN_URINE: "Urology",
  FREQUENT_THIRST: "Endocrinology",
  EAR_PAIN: "ENT",
  TOOTH_PAIN: "Dental",
  FEVER: "General Medicine",
  CHILLS: "General Medicine",
  FATIGUE: "General Medicine",
  NIGHT_SWEATS: "General Medicine",
  UNEXPLAINED_WEIGHT_LOSS: "General Medicine",
  SORE_THROAT: "ENT",
  RUNNY_NOSE: "ENT",
  LOSS_OF_SMELL: "ENT",
};
