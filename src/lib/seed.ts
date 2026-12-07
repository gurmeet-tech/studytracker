import type { ChapterStatus, DailyTargets, Subject } from "./types";

export const DEFAULT_DAILY_TARGETS: DailyTargets = {
  totalMinutes: 360, // 6 focused hours
  questionsTotal: 45, // daily Maths practice minimum
};

export interface StarterSubjectDefinition {
  name: string;
  color: string;
  targetMinutes: number;
  targetQuestions: number;
  chapters: string[];
}

/**
 * A standard CBSE-style Class 12 starting point. It is a real syllabus
 * skeleton the student can rename, reorder or delete — never fake progress.
 */
export const STARTER_SUBJECTS: StarterSubjectDefinition[] = [
  {
    name: "Mathematics",
    color: "#7aa2f7",
    targetMinutes: 120,
    targetQuestions: 45,
    chapters: [
      "Relations and Functions",
      "Inverse Trigonometric Functions",
      "Matrices",
      "Determinants",
      "Continuity and Differentiability",
      "Application of Derivatives",
      "Integrals",
      "Application of Integrals",
      "Differential Equations",
      "Vector Algebra",
      "Three Dimensional Geometry",
      "Linear Programming",
      "Probability",
    ],
  },
  {
    name: "Physics",
    color: "#bb9af7",
    targetMinutes: 120,
    targetQuestions: 0,
    chapters: [
      "Electric Charges and Fields",
      "Electrostatic Potential and Capacitance",
      "Current Electricity",
      "Moving Charges and Magnetism",
      "Magnetism and Matter",
      "Electromagnetic Induction",
      "Alternating Current",
      "Electromagnetic Waves",
      "Ray Optics and Optical Instruments",
      "Wave Optics",
      "Dual Nature of Radiation and Matter",
      "Atoms",
      "Nuclei",
      "Semiconductor Electronics",
    ],
  },
  {
    name: "Chemistry",
    color: "#9ece6a",
    targetMinutes: 120,
    targetQuestions: 0,
    chapters: [
      "Solutions",
      "Electrochemistry",
      "Chemical Kinetics",
      "The d- and f-Block Elements",
      "Coordination Compounds",
      "Haloalkanes and Haloarenes",
      "Alcohols, Phenols and Ethers",
      "Aldehydes, Ketones and Carboxylic Acids",
      "Amines",
      "Biomolecules",
    ],
  },
  {
    name: "English",
    color: "#e0af68",
    targetMinutes: 0,
    targetQuestions: 0,
    chapters: [
      "Flamingo — Prose and Poetry",
      "Vistas — Supplementary Reader",
      "Writing Skills and Comprehension",
    ],
  },
  {
    name: "Computer Science",
    color: "#f7768e",
    targetMinutes: 0,
    targetQuestions: 0,
    chapters: [
      "Python Revision",
      "Functions",
      "File Handling",
      "Data Structures",
      "Exception Handling",
      "Database Concepts",
      "Structured Query Language",
      "Computer Networks",
      "Data Communication",
      "Security and Ethics",
    ],
  },
];

export function starterSubject(
  definition: StarterSubjectDefinition,
  order: number,
  id: string,
  now: string,
): Subject {
  return {
    id,
    name: definition.name,
    color: definition.color,
    order,
    targetMinutes: definition.targetMinutes > 0 ? definition.targetMinutes : null,
    targetQuestions: definition.targetQuestions > 0 ? definition.targetQuestions : null,
    createdAt: now,
    updatedAt: now,
  };
}

export const MOTIVATIONAL_QUOTES: Array<{ text: string; author: string }> = [
  {
    text: "Discipline is choosing between what you want now and what you want most.",
    author: "Abraham Lincoln",
  },
  {
    text: "You do not rise to the level of your goals. You fall to the level of your systems.",
    author: "James Clear",
  },
  {
    text: "It always seems impossible until it is done.",
    author: "Nelson Mandela",
  },
  {
    text: "It is not that we have little time, but that we waste much of it.",
    author: "Seneca",
  },
];

export function quoteForDate(dateKeyValue: string): { text: string; author: string } {
  let hash = 0;
  for (const char of dateKeyValue) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return MOTIVATIONAL_QUOTES[hash % MOTIVATIONAL_QUOTES.length];
}

export const CHAPTER_STATUS_LABELS: Record<ChapterStatus, string> = {
  not_started: "Not started",
  in_progress: "In progress",
  completed: "Completed",
};
