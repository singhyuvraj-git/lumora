export const LEISURE_DEFAULTS = {
  SCHOOL: {
    sessionMinutes: Number(process.env.LEISURE_SCHOOL_SESSION_MIN || "10"),
    dailyMinutes: Number(process.env.LEISURE_SCHOOL_DAILY_MIN || "20"),
    maxSessionMinutes: 15,
    maxDailyMinutes: 30,
  },
  COLLEGE: {
    sessionMinutes: Number(process.env.LEISURE_COLLEGE_SESSION_MIN || "15"),
    dailyMinutes: Number(process.env.LEISURE_COLLEGE_DAILY_MIN || "30"),
    maxSessionMinutes: 20,
    maxDailyMinutes: 45,
  },
} as const;
