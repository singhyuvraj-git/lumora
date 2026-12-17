import type { StudentCategory } from "@prisma/client";

export interface ExternalResourceProvider {
  id: string;
  name: string;
  description: string;
  levels: StudentCategory[];
  buildUrl: (topic: string) => string;
  linkNote: string;
}

export const OER_PROVIDERS: ExternalResourceProvider[] = [
  {
    id: "khan-academy",
    name: "Khan Academy",
    description: "Free step-by-step video lessons and interactive practice exercises.",
    levels: ["SCHOOL", "COLLEGE"],
    buildUrl: (t) =>
      `https://www.khanacademy.org/search?referer=%2F&page_search_query=${encodeURIComponent(
        t
      )}`,
    linkNote: "Opens provider's search",
  },
  {
    id: "ncert",
    name: "NCERT Textbooks Portal",
    description: "Official free NCERT e-textbooks for Classes 1 to 12.",
    levels: ["SCHOOL"],
    buildUrl: () => "https://ncert.nic.in/textbook.php",
    linkNote: "Opens official NCERT textbook portal",
  },
  {
    id: "ck12",
    name: "CK-12 FlexBooks",
    description: "Interactive school science and maths FlexBooks and simulations.",
    levels: ["SCHOOL"],
    buildUrl: (t) =>
      `https://www.ck12.org/search/?q=${encodeURIComponent(t)}&referrer=search`,
    linkNote: "Opens provider's search",
  },
  {
    id: "nptel",
    name: "NPTEL (IIT / IISc)",
    description: "University-level engineering & science lecture courses from IITs and IISc.",
    levels: ["COLLEGE"],
    buildUrl: () => "https://nptel.ac.in/courses",
    linkNote: "Opens official NPTEL course catalogue",
  },
  {
    id: "swayam",
    name: "SWAYAM",
    description: "National open online courses across undergraduate & school disciplines.",
    levels: ["SCHOOL", "COLLEGE"],
    buildUrl: () => "https://swayam.gov.in/explorer",
    linkNote: "Opens SWAYAM course explorer",
  },
  {
    id: "openstax",
    name: "OpenStax (Rice University)",
    description: "Peer-reviewed, openly licensed high-school and college textbooks.",
    levels: ["SCHOOL", "COLLEGE"],
    buildUrl: () => "https://openstax.org/subjects",
    linkNote: "Opens OpenStax subject library",
  },
  {
    id: "mit-ocw",
    name: "MIT OpenCourseWare",
    description: "Openly licensed lecture notes, assignments, and exams from MIT courses.",
    levels: ["COLLEGE"],
    buildUrl: (t) =>
      `https://ocw.mit.edu/search/?q=${encodeURIComponent(t)}`,
    linkNote: "Opens provider's search",
  },
];

export function getExternalResourceLinks(
  topic: string,
  level: StudentCategory
) {
  const cleanTopic = topic.trim() || "mathematics";
  return OER_PROVIDERS.filter((p) => p.levels.includes(level)).map((p) => ({
    id: p.id,
    provider: p.name,
    description: p.description,
    url: p.buildUrl(cleanTopic),
    linkNote: p.linkNote,
  }));
}
