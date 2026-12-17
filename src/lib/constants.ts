export const SCHOOL_GRADES = [6, 7, 8, 9, 10, 11, 12] as const;

export const SCHOOL_BOARDS = [
  "CBSE",
  "ICSE/ISC",
  "State Board",
  "IB",
  "Cambridge",
  "Other",
] as const;

export const COLLEGE_YEARS = [1, 2, 3, 4, 5] as const;

export const SUBJECT_SUGGESTIONS_SCHOOL = [
  "Mathematics",
  "Science",
  "Physics",
  "Chemistry",
  "Biology",
  "English",
  "Social Science",
  "Computer Science",
] as const;

export const SUBJECT_SUGGESTIONS_COLLEGE = [
  "Data Structures & Algorithms",
  "Database Management Systems",
  "Calculus & Linear Algebra",
  "Operating Systems",
  "Computer Networks",
  "Discrete Mathematics",
  "Physics",
  "Economics",
] as const;

export const OBJECTIVE_OPTIONS = [
  {
    value: "IMPROVE_GRADES",
    label: "Improve my grades",
    description: "Stay aligned with my syllabus, strengthen weak topics, and score higher.",
    defaultMode: "EXAM",
  },
  {
    value: "EXAM_PREP",
    label: "Prepare for school/semester exams",
    description: "Focus on high-weightage exam topics, solved examples, and revision sheets.",
    defaultMode: "EXAM",
  },
  {
    value: "COMPETITIVE_EXAM",
    label: "Competitive exam readiness",
    description: "Drill conceptual fundamentals, problem patterns, and timed practice.",
    defaultMode: "EXAM",
  },
  {
    value: "EXPLORE",
    label: "Explore & understand deeply",
    description: "Connect ideas to real-world systems and explore beyond the textbook.",
    defaultMode: "EXPLORATION",
  },
  {
    value: "SKILL_BUILDING",
    label: "Build practical skills",
    description: "Learn through progressive concepts, intuition, and applied projects.",
    defaultMode: "EXPLORATION",
  },
] as const;

export const MATERIAL_FORMAT_OPTIONS = [
  { value: "DETAILED_NOTES", label: "Detailed notes", description: "Structured chapter-style explanations" },
  { value: "REVISION_NOTES", label: "Revision notes", description: "Crisp bullet points for quick review" },
  { value: "LECTURE", label: "Lecture script", description: "Conversational walkthrough like a live class" },
  { value: "SLIDES", label: "Learning slides", description: "Deck-style key takeaways & speaker notes" },
  { value: "SUMMARY", label: "Topic summary", description: "Big-picture synthesis in minutes" },
  { value: "PRACTICE_QUESTIONS", label: "Practice questions", description: "Graded problems with hints & solutions" },
  { value: "QUIZ", label: "MCQ quiz", description: "Self-test questions with explanations" },
  { value: "FLASHCARDS", label: "Flashcards", description: "Active-recall prompt & answer cards" },
  { value: "SOLVED_EXAMPLES", label: "Solved examples", description: "Step-by-step worked problems" },
  { value: "DEFINITIONS_FORMULAS", label: "Definitions & formulas", description: "Quick reference sheet" },
  { value: "REVISION_SHEET", label: "One-page revision sheet", description: "High-yield pre-exam cheat sheet" },
  { value: "SIMPLE_EXPLANATION", label: "Simple explanation", description: "Everyday language without jargon" },
  { value: "DIAGRAM", label: "Concept diagram", description: "Flowcharts & structural diagrams" },
] as const;

export const MATERIAL_TYPE_LABELS: Record<string, string> = Object.fromEntries(
  MATERIAL_FORMAT_OPTIONS.map((o) => [o.value, o.label])
);
