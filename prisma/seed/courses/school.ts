import { Difficulty, ExamImportance, StudentCategory } from "@prisma/client";

export interface SeedLesson {
  title: string;
  estimatedMinutes: number;
  contentMarkdown: string;
  resources: { provider: string; title: string; url: string }[];
}

export interface SeedQuizQuestion {
  prompt: string;
  options: [string, string, string, string];
  correctIndex: number;
  explanation: string;
}

export interface SeedTopic {
  title: string;
  slug: string;
  summary: string;
  examImportance: ExamImportance;
  keyTerms: string[];
  lesson: SeedLesson;
  quizTitle: string;
  questions: SeedQuizQuestion[];
}

export interface SeedModule {
  title: string;
  summary: string;
  topics: SeedTopic[];
}

export interface SeedCourse {
  slug: string;
  title: string;
  subtitle: string;
  description: string;
  level: StudentCategory;
  levelLabel: string;
  gradeMin?: number;
  gradeMax?: number;
  yearMin?: number;
  yearMax?: number;
  board?: string;
  categorySlug: string;
  difficulty: Difficulty;
  learningObjectives: string[];
  prerequisites: string[];
  estimatedHours: number;
  tags: string[];
  coverHue: number;
  modules: SeedModule[];
}

export const SCHOOL_COURSES: SeedCourse[] = [
  {
    slug: "class-8-mathematics-rational-numbers-linear-equations",
    title: "Class 8 Mathematics: Rational Numbers & Linear Equations",
    subtitle: "CBSE-aligned foundations in number systems and one-variable equations",
    description:
      "Master properties of rational numbers on the number line and solve single-variable linear equations with real-world word problems aligned with the Class 8 NCERT syllabus.",
    level: "SCHOOL",
    levelLabel: "Class 8 · CBSE",
    gradeMin: 8,
    gradeMax: 8,
    board: "CBSE",
    categorySlug: "mathematics",
    difficulty: "BEGINNER",
    learningObjectives: [
      "Verify closure, commutativity, associativity, and distributivity for rational numbers",
      "Represent rational numbers accurately between integers on a number line",
      "Solve linear equations in one variable using balancing and transposition",
      "Translate age, perimeter, and number word problems into algebraic equations",
    ],
    prerequisites: ["Integers and fractions (Class 7)", "Basic algebraic expressions"],
    estimatedHours: 6,
    tags: ["class 8", "cbse", "ncert", "rational numbers", "linear equations", "algebra"],
    coverHue: 178,
    modules: [
      {
        title: "Rational Numbers",
        summary: "Definition, algebraic properties, and number-line representation.",
        topics: [
          {
            title: "Properties of Rational Numbers",
            slug: "properties-of-rational-numbers",
            summary: "Closure, commutative, associative, identity, and distributive properties.",
            examImportance: "HIGH",
            keyTerms: ["Rational number", "Closure", "Additive identity", "Multiplicative inverse"],
            quizTitle: "Properties of Rational Numbers Quiz",
            lesson: {
              title: "Understanding Rational Numbers and Their Properties",
              estimatedMinutes: 12,
              contentMarkdown: `## What is a Rational Number?

A **rational number** is any number that can be written in the form $\\frac{p}{q}$, where $p$ and $q$ are integers and $q \\neq 0$. Examples include $\\frac{3}{4}$, $-\\frac{5}{7}$, $0$ (since $0 = \\frac{0}{1}$), and $6$ (since $6 = \\frac{6}{1}$).

## Core Algebraic Properties

Understanding these properties helps you simplify expressions faster in exams without multiplying large fractions blindly.

1. **Closure Property:** Rational numbers are closed under addition, subtraction, and multiplication. Division is **not** closed because division by $0$ is undefined.
2. **Commutativity:** Addition and multiplication are commutative ($a + b = b + a$ and $a \\times b = b \\times a$), whereas subtraction and division are not.
3. **Associativity:** $(a + b) + c = a + (b + c)$ and $(a \\times b) \\times c = a \\times (b \\times c)$.
4. **Identities:**
   - **Additive identity** is $0$: $a + 0 = a$.
   - **Multiplicative identity** is $1$: $a \\times 1 = a$.
5. **Inverses:**
   - The **additive inverse** (negative) of $\\frac{p}{q}$ is $-\\frac{p}{q}$ because $\\frac{p}{q} + \\left(-\\frac{p}{q}\\right) = 0$.
   - The **multiplicative inverse** (reciprocal) of a non-zero $\\frac{p}{q}$ is $\\frac{q}{p}$ because $\\frac{p}{q} \\times \\frac{q}{p} = 1$.

## Distributivity of Multiplication over Addition

For any three rational numbers $a, b, c$:

$$a(b + c) = ab + ac$$

**Example:** Simplify $\\frac{2}{5} \\times \\left(-\\frac{3}{7}\\right) - \\frac{1}{14} - \\frac{3}{7} \\times \\frac{3}{5}$.

Group the terms sharing $-\\frac{3}{7}$:

$$-\\frac{3}{7}\\left(\\frac{2}{5} + \\frac{3}{5}\\right) - \\frac{1}{14} = -\\frac{3}{7}(1) - \\frac{1}{14} = -\\frac{6}{14} - \\frac{1}{14} = -\\frac{7}{14} = -\\frac{1}{2}$$

> **Exam Tip:** Whenever two products share a common fraction, pull it out using the distributive property before finding a common denominator.`,
              resources: [
                {
                  provider: "NCERT",
                  title: "NCERT Class 8 Mathematics Textbooks Portal",
                  url: "https://ncert.nic.in/textbook.php",
                },
                {
                  provider: "Khan Academy",
                  title: "Class 8 Maths — Rational Numbers",
                  url: "https://www.khanacademy.org/math/in-in-class-8th-math-cbse",
                },
              ],
            },
            questions: [
              {
                prompt: "Which operation is NOT closed for the set of all rational numbers?",
                options: ["Addition", "Subtraction", "Multiplication", "Division"],
                correctIndex: 3,
                explanation: "Division by 0 is undefined, so rational numbers are not closed under division.",
              },
              {
                prompt: "What is the multiplicative inverse of -5/8?",
                options: ["5/8", "-8/5", "8/5", "0"],
                correctIndex: 1,
                explanation: "(-5/8) × (-8/5) = 40/40 = 1, so the reciprocal retains the negative sign: -8/5.",
              },
              {
                prompt: "The additive identity for rational numbers is:",
                options: ["1", "-1", "0", "Undefined"],
                correctIndex: 2,
                explanation: "Adding 0 to any rational number leaves it unchanged: a + 0 = a.",
              },
              {
                prompt: "Which property justifies writing 3/4 × (2/5 + 1/5) as (3/4 × 2/5) + (3/4 × 1/5)?",
                options: ["Closure", "Commutativity", "Associativity", "Distributivity"],
                correctIndex: 3,
                explanation: "Multiplication distributes over addition: a(b + c) = ab + ac.",
              },
            ],
          },
          {
            title: "Number Line & Rational Numbers Between Two Numbers",
            slug: "number-line-between-rationals",
            summary: "Plotting fractions on a number line and finding infinitely many rationals between any two.",
            examImportance: "MEDIUM",
            keyTerms: ["Number line", "Equivalent fractions", "Mean method", "Density property"],
            quizTitle: "Number Line & Density of Rationals Quiz",
            lesson: {
              title: "Representing Rationals and Finding Numbers Between Them",
              estimatedMinutes: 10,
              contentMarkdown: `## Plotting on the Number Line

To plot a rational number $\\frac{p}{q}$ ($q > 0$) on a number line:

1. Check its sign: positive numbers lie to the right of $0$, negative numbers to the left.
2. Divide each unit interval ($0$ to $1$, $1$ to $2$, etc.) into $q$ equal parts.
3. Count $p$ steps from $0$ in the appropriate direction.

For example, to plot $\\frac{7}{4} = 1\\frac{3}{4}$, divide the segment between $1$ and $2$ into $4$ equal intervals and pick the 3rd mark after $1$.

## Finding Rational Numbers Between Two Given Rationals

Unlike integers, between **any** two distinct rational numbers there exist **infinitely many** rational numbers. Two reliable methods appear in exams:

### Method 1: Equivalent Denominators
Convert both numbers to fractions with a sufficiently large common denominator.
To find 5 rational numbers between $-\\frac{2}{3}$ and $\\frac{1}{2}$:
- Common denominator $6$ gives $-\\frac{4}{6}$ and $\\frac{3}{6}$.
- Already we have $-\\frac{3}{6}, -\\frac{2}{6}, -\\frac{1}{6}, 0, \\frac{1}{6}, \\frac{2}{6}$ between them! If you need more, multiply numerator and denominator by $10$.

### Method 2: The Mean Method
If $a < b$, then their mean $\\frac{a + b}{2}$ always satisfies:

$$a < \\frac{a + b}{2} < b$$

Repeating this on either half produces as many intermediate rational numbers as needed.`,
              resources: [
                {
                  provider: "Khan Academy",
                  title: "Rational numbers on the number line",
                  url: "https://www.khanacademy.org/math/in-in-class-8th-math-cbse",
                },
              ],
            },
            questions: [
              {
                prompt: "How many rational numbers lie between 1/4 and 1/2?",
                options: ["Only 1", "Exactly 4", "Exactly 10", "Infinitely many"],
                correctIndex: 3,
                explanation: "Rational numbers are dense: between any two distinct rationals there are infinitely many others.",
              },
              {
                prompt: "To represent -5/6 on a number line, each unit segment to the left of 0 should be divided into how many equal parts?",
                options: ["5 parts", "6 parts", "11 parts", "1 part"],
                correctIndex: 1,
                explanation: "The denominator (6) tells you how many equal parts each unit interval is split into.",
              },
              {
                prompt: "Using the mean method, what rational number lies exactly halfway between 1/3 and 1/2?",
                options: ["1/5", "2/5", "5/12", "5/6"],
                correctIndex: 2,
                explanation: "The mean is (1/3 + 1/2) / 2 = (5/6) / 2 = 5/12.",
              },
              {
                prompt: "Which of the following lies between -1/2 and 0?",
                options: ["-3/4", "-1/3", "1/4", "-1"],
                correctIndex: 1,
                explanation: "-1/2 = -0.5 and -1/3 ≈ -0.333, so -0.5 < -0.333 < 0.",
              },
            ],
          },
        ],
      },
      {
        title: "Linear Equations in One Variable",
        summary: "Solving equations with variables on both sides and translating word problems.",
        topics: [
          {
            title: "Solving Linear Equations with Transposition",
            slug: "solving-linear-equations-transposition",
            summary: "Balancing equations when the variable appears on one or both sides.",
            examImportance: "HIGH",
            keyTerms: ["Linear equation", "LHS & RHS", "Transposition", "Solution"],
            quizTitle: "Solving Linear Equations Quiz",
            lesson: {
              title: "Solving Linear Equations in One Variable",
              estimatedMinutes: 12,
              contentMarkdown: `## What Makes an Equation Linear?

A **linear equation in one variable** has only one variable (usually $x$) and its highest power is $1$. For example, $3x - 7 = 11$ or $5x + 2 = 3x - 8$.

## The Balancing Principle & Transposition

Think of an equation as a balanced weighing scale: whatever you add, subtract, multiply, or divide on the Left-Hand Side (LHS), you must do equally on the Right-Hand Side (RHS). **Transposition** is simply the shortcut of moving a term across the $=$ sign while reversing its operation:

- $+a$ on one side becomes $-a$ on the other.
- $\\times a$ becomes $\\div a$ (for $a \\neq 0$).

\`\`\`mermaid
flowchart LR
  A["5x - 3 = 2x + 9"] -->|"Transpose 2x to LHS"| B["5x - 2x - 3 = 9"]
  B -->|"Transpose -3 to RHS"| C["3x = 9 + 3"]
  C -->|"Divide by 3"| D["x = 4"]
\`\`\`

## Worked Example with Fractions

Solve $\\frac{x - 3}{5} = \\frac{x + 1}{3}$.

1. Cross-multiply: $3(x - 3) = 5(x + 1)$
2. Expand brackets: $3x - 9 = 5x + 5$
3. Collect $x$ terms on one side and constants on the other:
   $$-9 - 5 = 5x - 3x \\implies -14 = 2x \\implies x = -7$$
4. **Always verify:** LHS $= \\frac{-7-3}{5} = -2$, RHS $= \\frac{-7+1}{3} = -2$. Both match!`,
              resources: [
                {
                  provider: "NCERT",
                  title: "NCERT Class 8 Chapter 2 — Linear Equations",
                  url: "https://ncert.nic.in/textbook.php",
                },
                {
                  provider: "Khan Academy",
                  title: "Linear equations in one variable",
                  url: "https://www.khanacademy.org/math/in-in-class-8th-math-cbse",
                },
              ],
            },
            questions: [
              {
                prompt: "Solve for x: 4x - 7 = 2x + 9",
                options: ["x = 1", "x = 4", "x = 8", "x = 16"],
                correctIndex: 2,
                explanation: "4x - 2x = 9 + 7 gives 2x = 16, so x = 8.",
              },
              {
                prompt: "What is the value of y if (y + 4) / 3 = 5?",
                options: ["11", "15", "19", "1"],
                correctIndex: 0,
                explanation: "Multiply both sides by 3: y + 4 = 15, so y = 11.",
              },
              {
                prompt: "Which of the following is NOT a linear equation in one variable?",
                options: ["2x + 5 = 9", "x/3 - 1 = 4", "x² + 2 = 6", "7 - 3y = y"],
                correctIndex: 2,
                explanation: "x² + 2 = 6 has degree 2, so it is quadratic rather than linear.",
              },
              {
                prompt: "Solve: 3(t - 2) = 2(t + 1)",
                options: ["t = 4", "t = 8", "t = -4", "t = 2"],
                correctIndex: 1,
                explanation: "3t - 6 = 2t + 2 -> 3t - 2t = 2 + 6 -> t = 8.",
              },
            ],
          },
          {
            title: "Word Problems on Linear Equations",
            slug: "word-problems-linear-equations",
            summary: "Setting up equations from age, ratio, and geometry statements.",
            examImportance: "HIGH",
            keyTerms: ["Unknown variable", "Ratio multiplier", "Perimeter formula", "Verification"],
            quizTitle: "Word Problems on Linear Equations Quiz",
            lesson: {
              title: "Translating Word Problems into Equations",
              estimatedMinutes: 12,
              contentMarkdown: `## A 4-Step Method for Word Problems

Word problems often feel tricky only because we rush to guess the answer. Instead, follow a calm four-step workflow:

1. **Assign a clear variable** ($x$) to the unknown quantity (or to the base unit in a ratio).
2. **Translate each English phrase** into algebra:
   - "5 more than twice a number" $\\rightarrow 2x + 5$
   - "Two numbers in the ratio $3:5$" $\\rightarrow 3x$ and $5x$
   - "Three consecutive integers" $\\rightarrow x, x+1, x+2$
3. **Write the equality** and solve for $x$.
4. **Answer the exact question asked** (for instance, if $x$ is the width, remember to report both length and width if asked!).

## Worked Example: Age Problem

*A mother is 3 times as old as her daughter. After 12 years, she will be twice as old as her daughter. Find their present ages.*

- Let daughter's present age $= x$ years. Then mother's present age $= 3x$ years.
- After 12 years: daughter is $x + 12$, mother is $3x + 12$.
- Condition: $3x + 12 = 2(x + 12)$
- Expand & solve: $3x + 12 = 2x + 24 \\implies x = 12$.
- **Present ages:** Daughter $= 12$ years, Mother $= 36$ years. Check: in 12 years they are $24$ and $48$, and $48 = 2 \\times 24$.`,
              resources: [
                {
                  provider: "Khan Academy",
                  title: "Linear equation word problems",
                  url: "https://www.khanacademy.org/math/in-in-class-8th-math-cbse",
                },
              ],
            },
            questions: [
              {
                prompt: "The sum of three consecutive integers is 51. What is the smallest of the three integers?",
                options: ["15", "16", "17", "18"],
                correctIndex: 1,
                explanation: "x + (x+1) + (x+2) = 51 -> 3x + 3 = 51 -> 3x = 48 -> x = 16.",
              },
              {
                prompt: "Two numbers are in the ratio 5:3 and differ by 18. What is the larger number?",
                options: ["27", "36", "45", "54"],
                correctIndex: 2,
                explanation: "5x - 3x = 18 -> 2x = 18 -> x = 9. Larger number = 5 × 9 = 45.",
              },
              {
                prompt: "The perimeter of a rectangle is 40 cm. If its length is 4 cm more than its width, find the width.",
                options: ["6 cm", "8 cm", "12 cm", "10 cm"],
                correctIndex: 1,
                explanation: "2(w + w + 4) = 40 -> 2w + 4 = 20 -> 2w = 16 -> w = 8 cm.",
              },
              {
                prompt: "If 7 is subtracted from three times a number, the result is 20. What is the number?",
                options: ["7", "9", "11", "27"],
                correctIndex: 1,
                explanation: "3x - 7 = 20 -> 3x = 27 -> x = 9.",
              },
            ],
          },
        ],
      },
    ],
  },
  {
    slug: "class-10-mathematics-quadratics-arithmetic-progressions",
    title: "Class 10 Mathematics: Quadratic Equations & Arithmetic Progressions",
    subtitle: "Board-exam essentials: discriminant analysis, factorisation, and nth-term sums",
    description:
      "Build complete fluency in solving quadratic equations by factorisation and the quadratic formula, interpreting discriminants, and working with arithmetic progressions.",
    level: "SCHOOL",
    levelLabel: "Class 10 · CBSE",
    gradeMin: 10,
    gradeMax: 10,
    board: "CBSE",
    categorySlug: "mathematics",
    difficulty: "INTERMEDIATE",
    learningObjectives: [
      "Identify standard quadratic equations and find roots via factorisation",
      "Apply the quadratic formula and classify roots using the discriminant",
      "Find the nth term and sum of n terms of an Arithmetic Progression",
    ],
    prerequisites: ["Linear equations", "Factorisation of polynomials (Class 9)"],
    estimatedHours: 7,
    tags: ["class 10", "cbse", "quadratic equations", "discriminant", "arithmetic progression"],
    coverHue: 215,
    modules: [
      {
        title: "Quadratic Equations",
        summary: "Factorisation, the quadratic formula, and nature of roots.",
        topics: [
          {
            title: "Standard Form & Solving by Factorisation",
            slug: "quadratic-standard-form-factorisation",
            summary: "Splitting the middle term to find roots of ax² + bx + c = 0.",
            examImportance: "HIGH",
            keyTerms: ["Quadratic equation", "Roots", "Splitting middle term", "Zero-product rule"],
            quizTitle: "Quadratic Factorisation Quiz",
            lesson: {
              title: "Quadratic Equations and Factorisation",
              estimatedMinutes: 12,
              contentMarkdown: `## Standard Form

A **quadratic equation** in variable $x$ is any equation reducible to the standard form:

$$ax^2 + bx + c = 0, \\quad a \\neq 0$$

The values of $x$ that satisfy this equation are called its **roots** (or zeroes of the corresponding polynomial). A quadratic equation has at most **two** roots.

## Solving by Splitting the Middle Term

To factorise $ax^2 + bx + c = 0$:

1. Compute the product $ac$.
2. Find two integers $p$ and $q$ such that $p + q = b$ and $p \\cdot q = ac$.
3. Rewrite $bx$ as $px + qx$, group pairs, and factor out common terms.
4. Apply the **zero-product property**: if $A \\cdot B = 0$, then $A = 0$ or $B = 0$.

**Worked Example:** Solve $2x^2 - 5x + 3 = 0$.
- Here $a = 2, b = -5, c = 3$, so $ac = 6$.
- Split $-5$ into $-2$ and $-3$ (since $(-2) + (-3) = -5$ and $(-2)(-3) = 6$).
- $2x^2 - 2x - 3x + 3 = 0 \\implies 2x(x - 1) - 3(x - 1) = 0 \\implies (2x - 3)(x - 1) = 0$.
- Thus $x = \\frac{3}{2}$ or $x = 1$.

> **Common Trap:** Never cancel a variable $x$ from both sides of $x^2 = 5x$; you would lose the root $x = 0$. Always move terms to one side and factor: $x(x - 5) = 0$.`,
              resources: [
                {
                  provider: "NCERT",
                  title: "NCERT Class 10 Mathematics — Quadratic Equations",
                  url: "https://ncert.nic.in/textbook.php",
                },
                {
                  provider: "Khan Academy",
                  title: "Class 10 Maths — Quadratic Equations",
                  url: "https://www.khanacademy.org/math/in-in-grade-10-ncert",
                },
              ],
            },
            questions: [
              {
                prompt: "What are the roots of x² - 7x + 12 = 0?",
                options: ["3 and 4", "-3 and -4", "2 and 6", "1 and 12"],
                correctIndex: 0,
                explanation: "(x - 3)(x - 4) = 0 gives x = 3 and x = 4.",
              },
              {
                prompt: "Which of the following is NOT a quadratic equation?",
                options: ["(x + 1)² = 2(x - 3)", "x² - 2x = (-2)(3 - x)", "(x - 2)(x + 1) = (x - 1)(x + 3)", "x(2x + 3) = x² + 1"],
                correctIndex: 2,
                explanation: "Expanding (x-2)(x+1) = x² - x - 2 and (x-1)(x+3) = x² + 2x - 3; the x² terms cancel, leaving a linear equation.",
              },
              {
                prompt: "If one root of x² + kx - 6 = 0 is 2, what is the value of k?",
                options: ["1", "-1", "2", "-5"],
                correctIndex: 0,
                explanation: "Substitute x = 2: 4 + 2k - 6 = 0 -> 2k = 2 -> k = 1.",
              },
              {
                prompt: "What are the roots of 3x² - 6x = 0?",
                options: ["Only 2", "0 and 2", "0 and -2", "3 and 2"],
                correctIndex: 1,
                explanation: "Factor 3x(x - 2) = 0, giving x = 0 and x = 2.",
              },
            ],
          },
          {
            title: "Quadratic Formula & Nature of Roots",
            slug: "quadratic-formula-discriminant",
            summary: "Using D = b² - 4ac to find roots and classify real vs non-real roots.",
            examImportance: "HIGH",
            keyTerms: ["Quadratic formula", "Discriminant", "Equal roots", "Distinct real roots"],
            quizTitle: "Quadratic Formula & Discriminant Quiz",
            lesson: {
              title: "The Quadratic Formula and Discriminant",
              estimatedMinutes: 12,
              contentMarkdown: `## The Quadratic Formula

When splitting the middle term is difficult (for example, when roots are irrational), use the **quadratic formula** for $ax^2 + bx + c = 0$:

$$x = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}$$

## Nature of Roots via the Discriminant

The expression $D = b^2 - 4ac$ inside the square root is called the **discriminant**. Its sign immediately tells you how many real roots exist:

\`\`\`mermaid
flowchart TD
  D["Compute D = b² - 4ac"] --> G{"D > 0 ?"}
  G -->|Yes| R1["Two distinct real roots"]
  G -->|No| E{"D = 0 ?"}
  E -->|Yes| R2["Two equal real roots: x = -b / 2a"]
  E -->|No| R3["No real roots (D < 0)"]
\`\`\`

## Board-Exam Favourite: Finding Unknown $k$ for Equal Roots

**Problem:** Find $k$ so that $2x^2 + kx + 3 = 0$ has two equal real roots.
- Equal roots occur when $D = 0$.
- $b^2 - 4ac = k^2 - 4(2)(3) = k^2 - 24 = 0$.
- Therefore $k = \\pm \\sqrt{24} = \\pm 2\\sqrt{6}$.

> **📌 Memorise:** $D > 0 \\rightarrow$ 2 distinct real roots; $D = 0 \\rightarrow$ 2 equal real roots; $D < 0 \\rightarrow$ no real roots.`,
              resources: [
                {
                  provider: "Khan Academy",
                  title: "The quadratic formula and discriminant",
                  url: "https://www.khanacademy.org/math/in-in-grade-10-ncert",
                },
              ],
            },
            questions: [
              {
                prompt: "What is the discriminant of 2x² - 4x + 3 = 0?",
                options: ["8", "-8", "40", "0"],
                correctIndex: 1,
                explanation: "D = (-4)² - 4(2)(3) = 16 - 24 = -8.",
              },
              {
                prompt: "If a quadratic equation has two equal real roots, then its discriminant D equals:",
                options: ["Greater than 0", "Less than 0", "0", "1"],
                correctIndex: 2,
                explanation: "When D = 0, the ±√D term vanishes, leaving two equal roots at -b/(2a).",
              },
              {
                prompt: "For what positive value of k does x² + kx + 9 = 0 have equal roots?",
                options: ["3", "6", "9", "18"],
                correctIndex: 1,
                explanation: "D = k² - 4(1)(9) = 0 -> k² = 36 -> positive k = 6.",
              },
              {
                prompt: "How many real roots does 3x² - 5x + 2 = 0 have?",
                options: ["No real roots", "Two equal real roots", "Two distinct real roots", "Infinitely many"],
                correctIndex: 2,
                explanation: "D = (-5)² - 4(3)(2) = 25 - 24 = 1 > 0, so there are two distinct real roots.",
              },
            ],
          },
        ],
      },
      {
        title: "Arithmetic Progressions",
        summary: "Common difference, nth term, and sum of first n terms.",
        topics: [
          {
            title: "The nth Term of an Arithmetic Progression",
            slug: "ap-nth-term",
            summary: "Identifying AP sequences and computing any term using a_n = a + (n - 1)d.",
            examImportance: "HIGH",
            keyTerms: ["First term (a)", "Common difference (d)", "General term (a_n)", "Finite AP"],
            quizTitle: "AP nth Term Quiz",
            lesson: {
              title: "Arithmetic Progressions and the nth Term",
              estimatedMinutes: 11,
              contentMarkdown: `## What is an Arithmetic Progression (AP)?

An **Arithmetic Progression** is a list of numbers in which each term after the first is obtained by adding a fixed number $d$ (called the **common difference**) to the preceding term. Note that $d$ can be positive, zero, or negative!

To check if a sequence $a_1, a_2, a_3, \\dots$ is an AP, verify that $a_2 - a_1 = a_3 - a_2 = \\dots = d$.

## General ($n$th) Term Formula

If the first term is $a$ and the common difference is $d$:
- 1st term: $a$
- 2nd term: $a + d$
- 3rd term: $a + 2d$
- **$n$th term:**

$$a_n = a + (n - 1)d$$

**Example:** Find the 15th term of the AP $10, 7, 4, \\dots$
- Here $a = 10$ and $d = 7 - 10 = -3$.
- $a_{15} = 10 + (15 - 1)(-3) = 10 - 42 = -32$.

**Checking Membership:** To check if $-150$ is a term of $11, 8, 5, 2, \\dots$, solve $11 + (n-1)(-3) = -150$. Here $n$ must turn out to be a **positive integer**. If $n$ is fractional or negative, the number does not belong to the AP.`,
              resources: [
                {
                  provider: "NCERT",
                  title: "NCERT Class 10 — Arithmetic Progressions",
                  url: "https://ncert.nic.in/textbook.php",
                },
                {
                  provider: "Khan Academy",
                  title: "Arithmetic progressions",
                  url: "https://www.khanacademy.org/math/in-in-grade-10-ncert",
                },
              ],
            },
            questions: [
              {
                prompt: "What is the common difference of the AP: 3, -2, -7, -12, ...?",
                options: ["5", "-5", "1", "-1"],
                correctIndex: 1,
                explanation: "d = a₂ - a₁ = -2 - 3 = -5.",
              },
              {
                prompt: "Find the 10th term of the AP: 2, 7, 12, ...",
                options: ["45", "47", "52", "42"],
                correctIndex: 1,
                explanation: "a₁₀ = 2 + (10 - 1)×5 = 2 + 45 = 47.",
              },
              {
                prompt: "If the nth term of an AP is 3n + 4, what is its common difference?",
                options: ["4", "7", "3", "1"],
                correctIndex: 2,
                explanation: "a₁ = 7, a₂ = 10, so d = 10 - 7 = 3 (the coefficient of n).",
              },
              {
                prompt: "How many two-digit numbers are divisible by 3?",
                options: ["28", "30", "32", "33"],
                correctIndex: 1,
                explanation: "First is 12, last is 99, d = 3. 99 = 12 + (n-1)3 -> 87 = 3(n-1) -> n - 1 = 29 -> n = 30.",
              },
            ],
          },
          {
            title: "Sum of First n Terms of an AP",
            slug: "ap-sum-n-terms",
            summary: "Applying S_n formulas and deriving a_n from S_n.",
            examImportance: "HIGH",
            keyTerms: ["Sum of n terms", "Last term (l)", "Gauss pairing", "S_n - S_{n-1}"],
            quizTitle: "Sum of AP Terms Quiz",
            lesson: {
              title: "Sum of the First n Terms of an AP",
              estimatedMinutes: 11,
              contentMarkdown: `## Deriving and Using $S_n$

The sum $S_n$ of the first $n$ terms of an AP with first term $a$ and common difference $d$ is:

$$S_n = \\frac{n}{2}\\big[2a + (n - 1)d\\big]$$

When the first term $a$ and the last term $l = a_n$ are already known, this simplifies cleanly to:

$$S_n = \\frac{n}{2}(a + l)$$

## Useful Exam Identity: Finding $a_n$ from $S_n$

If a problem gives you a formula for $S_n$ directly, remember that adding one more term turns $S_{n-1}$ into $S_n$. Therefore:

$$a_n = S_n - S_{n-1} \\quad (n \\ge 2), \\quad \\text{and} \\quad a_1 = S_1$$

**Worked Example:** Find the sum of the first 20 positive integers.
- $a = 1, l = 20, n = 20$.
- $S_{20} = \\frac{20}{2}(1 + 20) = 10 \\times 21 = 210$.

> **📌 Memorise:** For the first $n$ natural numbers, $S_n = \\frac{n(n+1)}{2}$.`,
              resources: [
                {
                  provider: "Khan Academy",
                  title: "Sum of first n terms of an AP",
                  url: "https://www.khanacademy.org/math/in-in-grade-10-ncert",
                },
              ],
            },
            questions: [
              {
                prompt: "What is the sum of the first 10 terms of the AP: 2, 4, 6, ...?",
                options: ["100", "110", "90", "120"],
                correctIndex: 1,
                explanation: "a = 2, d = 2, n = 10. S₁₀ = (10/2)[4 + 9×2] = 5 × 22 = 110.",
              },
              {
                prompt: "If an AP has first term 5, last term 45, and sum 400, how many terms does it have?",
                options: ["14", "16", "18", "20"],
                correctIndex: 1,
                explanation: "400 = (n/2)(5 + 45) = 25n -> n = 16.",
              },
              {
                prompt: "If the sum of n terms is S_n = 2n² + 3n, what is the first term a₁?",
                options: ["2", "3", "5", "7"],
                correctIndex: 2,
                explanation: "a₁ = S₁ = 2(1)² + 3(1) = 5.",
              },
              {
                prompt: "What is the sum of the first 100 positive integers?",
                options: ["5000", "5050", "4950", "5100"],
                correctIndex: 1,
                explanation: "n(n+1)/2 = 100 × 101 / 2 = 5050.",
              },
            ],
          },
        ],
      },
    ],
  },
  {
    slug: "class-10-science-life-processes-electricity",
    title: "Class 10 Science: Life Processes & Electricity",
    subtitle: "Biology of nutrition & transport paired with Ohm's Law and electric circuits",
    description:
      "Explore essential biological systems (photosynthesis, respiration, circulation) alongside Class 10 physics foundations in electric current, Ohm's Law, and series/parallel circuits.",
    level: "SCHOOL",
    levelLabel: "Class 10 · CBSE",
    gradeMin: 10,
    gradeMax: 10,
    board: "CBSE",
    categorySlug: "science",
    difficulty: "INTERMEDIATE",
    learningObjectives: [
      "Explain autotrophic nutrition and the stages of photosynthesis",
      "Trace human respiration and double circulation in the heart",
      "Apply Ohm's Law and calculate equivalent resistance in series and parallel circuits",
    ],
    prerequisites: ["Basic cell biology", "Simple electric circuits (Class 7–8)"],
    estimatedHours: 6.5,
    tags: ["class 10", "science", "biology", "physics", "photosynthesis", "electricity", "ohm's law"],
    coverHue: 145,
    modules: [
      {
        title: "Life Processes",
        summary: "Nutrition, photosynthesis, respiration, and transport in organisms.",
        topics: [
          {
            title: "Autotrophic Nutrition & Photosynthesis",
            slug: "autotrophic-nutrition-photosynthesis",
            summary: "How green plants convert light energy into chemical energy.",
            examImportance: "HIGH",
            keyTerms: ["Chlorophyll", "Stomata", "Light reaction", "Dark reaction"],
            quizTitle: "Photosynthesis & Nutrition Quiz",
            lesson: {
              title: "Photosynthesis in Green Plants",
              estimatedMinutes: 11,
              contentMarkdown: `## Autotrophic Nutrition

Living organisms require energy and raw materials for growth and repair. **Autotrophs** (such as green plants and cyanobacteria) synthesise their own organic food from simple inorganic substances ($CO_2$ and $H_2O$) using sunlight.

## The Balanced Equation of Photosynthesis

$$6CO_2 + 12H_2O \\xrightarrow{\\text{Chlorophyll, Sunlight}} C_6H_{12}O_6 + 6O_2 + 6H_2O$$

Excess glucose is stored in plants as **starch** (just as animals store excess glucose as **glycogen**).

## Three Key Events in Photosynthesis

\`\`\`mermaid
flowchart LR
  A["1. Absorption of light energy by chlorophyll"] --> B["2. Conversion to chemical energy & splitting of water into H₂ and O₂"]
  B --> C["3. Reduction of CO₂ to carbohydrates"]
\`\`\`

Notice that these steps do not always happen immediately one after another—desert plants absorb $CO_2$ at night to minimise water loss through open **stomata**, and complete the third step during the day when light energy is available.

## Role of Guard Cells and Stomata

**Stomata** are tiny pores on leaf surfaces responsible for gas exchange ($CO_2$ intake, $O_2$ release) and transpiration. Guard cells swell when water flows in, opening the stomatal pore, and shrink when they lose water, closing the pore.`,
              resources: [
                {
                  provider: "NCERT",
                  title: "NCERT Class 10 Science — Life Processes",
                  url: "https://ncert.nic.in/textbook.php",
                },
                {
                  provider: "Khan Academy",
                  title: "Class 10 Biology — Life Processes",
                  url: "https://www.khanacademy.org/science/in-in-class-10-biology",
                },
              ],
            },
            questions: [
              {
                prompt: "In what form do plants store excess carbohydrates produced during photosynthesis?",
                options: ["Glycogen", "Starch", "Cellulose only", "Amino acids"],
                correctIndex: 1,
                explanation: "Plants store reserve carbohydrates as starch, whereas animals store them as glycogen.",
              },
              {
                prompt: "Which gas is released as a by-product from the splitting of water during photosynthesis?",
                options: ["Carbon dioxide", "Nitrogen", "Oxygen", "Methane"],
                correctIndex: 2,
                explanation: "Photolysis splits water molecules into hydrogen and oxygen gas.",
              },
              {
                prompt: "Opening and closing of stomatal pores is directly controlled by:",
                options: ["Xylem vessels", "Guard cells", "Phloem companion cells", "Root hairs"],
                correctIndex: 1,
                explanation: "Turgidity changes in guard cells open and close the stomatal pore.",
              },
              {
                prompt: "Why do desert plants typically take up CO₂ at night?",
                options: [
                  "Chlorophyll works only in darkness",
                  "To reduce daytime water loss through open stomata",
                  "Oxygen is absent during the day",
                  "Soil temperature is higher at night",
                ],
                correctIndex: 1,
                explanation: "Keeping stomata closed during the hot day prevents excessive transpiration.",
              },
            ],
          },
          {
            title: "Respiration & Human Circulation",
            slug: "respiration-human-circulation",
            summary: "Aerobic vs anaerobic pathways and double circulation through the heart.",
            examImportance: "HIGH",
            keyTerms: ["Pyruvate", "ATP", "Alveoli", "Double circulation"],
            quizTitle: "Respiration & Circulation Quiz",
            lesson: {
              title: "Cellular Respiration and Double Circulation",
              estimatedMinutes: 12,
              contentMarkdown: `## Breakdown of Glucose Pathways

In all cells, 6-carbon **glucose** is first broken down in the cytoplasm into a 3-carbon molecule called **pyruvate**. What happens next depends on oxygen availability:

- **Absence of oxygen (Yeast):** Produces ethanol, $CO_2$, and 2 ATP (fermentation).
- **Lack of oxygen (Muscle cells during intense exercise):** Produces **lactic acid** and 2 ATP, causing cramps.
- **Presence of oxygen (Mitochondria):** Completely breaks down pyruvate into $CO_2$, water, and a large amount of energy (~38 ATP).

## Double Circulation in Humans

Humans have a four-chambered heart that completely separates oxygenated and deoxygenated blood—essential for warm-blooded animals with high energy needs.

\`\`\`mermaid
flowchart LR
  Body["Body Tissues"] -->|"Deoxygenated blood"| RA["Right Atrium & Ventricle"]
  RA -->|"Pulmonary artery"| Lungs["Lungs (Gas exchange in Alveoli)"]
  Lungs -->|"Oxygenated blood"| LA["Left Atrium & Ventricle"]
  LA -->|"Aorta"| Body
\`\`\`

Because blood passes through the heart **twice** during each complete cycle (pulmonary circuit + systemic circuit), this is called **double circulation**. **Arteries** carry blood away from the heart under high pressure (thick elastic walls), while **veins** have valves to prevent backward flow.`,
              resources: [
                {
                  provider: "Khan Academy",
                  title: "Respiration and circulation — Class 10",
                  url: "https://www.khanacademy.org/science/in-in-class-10-biology",
                },
              ],
            },
            questions: [
              {
                prompt: "Where does the breakdown of pyruvate into carbon dioxide and water take place?",
                options: ["Cytoplasm", "Mitochondria", "Chloroplast", "Nucleus"],
                correctIndex: 1,
                explanation: "Glycolysis (glucose -> pyruvate) occurs in the cytoplasm; aerobic breakdown of pyruvate occurs in mitochondria.",
              },
              {
                prompt: "Sudden muscle cramps during vigorous exercise are caused by accumulation of:",
                options: ["Ethanol", "Lactic acid", "Urea", "Starch"],
                correctIndex: 1,
                explanation: "Lack of sufficient oxygen in muscle cells shifts pyruvate breakdown to lactic acid.",
              },
              {
                prompt: "Which blood vessels carry blood away from the heart and have thick elastic walls?",
                options: ["Veins", "Capillaries", "Arteries", "Lymph vessels"],
                correctIndex: 2,
                explanation: "Arteries receive blood directly from the heart under high pressure.",
              },
              {
                prompt: "Why is separation of oxygenated and deoxygenated blood important in mammals and birds?",
                options: [
                  "To allow slow metabolism",
                  "To supply high energy for maintaining constant body temperature",
                  "Because they have only two heart chambers",
                  "To avoid producing ATP",
                ],
                correctIndex: 1,
                explanation: "Warm-blooded animals require continuous high oxygen delivery to regulate body temperature.",
              },
            ],
          },
        ],
      },
      {
        title: "Electricity & Circuits",
        summary: "Current, potential difference, Ohm's Law, and resistor networks.",
        topics: [
          {
            title: "Electric Current, Potential Difference & Ohm's Law",
            slug: "electric-current-ohms-law",
            summary: "Quantifying charge flow, voltage, and electrical resistance.",
            examImportance: "HIGH",
            keyTerms: ["Ampere", "Volt", "Ohm's Law", "Resistivity"],
            quizTitle: "Ohm's Law & Resistance Quiz",
            lesson: {
              title: "Current, Potential Difference, and Ohm's Law",
              estimatedMinutes: 11,
              contentMarkdown: `## Electric Current and Potential Difference

- **Electric Current ($I$)** is the rate of flow of electric charge:
  $$I = \\frac{Q}{t} \\quad (\\text{SI unit: Ampere, A})$$
- **Potential Difference ($V$)** between two points is the work done $W$ to move a unit charge $Q$ between them:
  $$V = \\frac{W}{Q} \\quad (\\text{SI unit: Volt, V})$$

An **ammeter** is always connected in **series**, whereas a **voltmeter** is connected in **parallel** across the component.

## Ohm's Law

At constant temperature, the current $I$ flowing through a metallic conductor is directly proportional to the potential difference $V$ across its ends:

$$V = I R$$

where $R$ is the **resistance** measured in Ohms ($\\Omega$). On a $V$–$I$ graph, a straight line through the origin indicates an ohmic conductor, and its slope ($V / I$) gives $R$.

## Factors Affecting Resistance

$$R = \\rho \\frac{l}{A}$$

Resistance increases with length $l$, decreases with cross-sectional area $A$, and depends on the material's **resistivity** ($\\rho$) and temperature.`,
              resources: [
                {
                  provider: "NCERT",
                  title: "NCERT Class 10 Science — Electricity",
                  url: "https://ncert.nic.in/textbook.php",
                },
                {
                  provider: "Khan Academy",
                  title: "Class 10 Physics — Electricity",
                  url: "https://www.khanacademy.org/science/in-in-class10th-physics",
                },
              ],
            },
            questions: [
              {
                prompt: "A current of 0.5 A flows through a bulb filament for 10 minutes. How much electric charge flows?",
                options: ["5 C", "30 C", "300 C", "600 C"],
                correctIndex: 2,
                explanation: "t = 10 × 60 = 600 s. Q = I × t = 0.5 × 600 = 300 C.",
              },
              {
                prompt: "How should a voltmeter be connected in a circuit to measure potential difference across a resistor?",
                options: ["In series", "In parallel", "Either series or parallel", "Connected only to the switch"],
                correctIndex: 1,
                explanation: "Voltmeters have high resistance and are connected in parallel across the component.",
              },
              {
                prompt: "If a wire of resistance R is stretched to double its length while keeping volume constant (area halves), its new resistance becomes:",
                options: ["R/2", "2R", "4R", "R"],
                correctIndex: 2,
                explanation: "R' = ρ(2l)/(A/2) = 4 ρl/A = 4R.",
              },
              {
                prompt: "An electric iron draws 4 A from a 220 V supply. What is its resistance?",
                options: ["55 Ω", "880 Ω", "224 Ω", "110 Ω"],
                correctIndex: 0,
                explanation: "R = V / I = 220 / 4 = 55 Ω.",
              },
            ],
          },
          {
            title: "Resistors in Series and Parallel",
            slug: "resistors-series-parallel",
            summary: "Equivalent resistance and why domestic wiring uses parallel circuits.",
            examImportance: "HIGH",
            keyTerms: ["Series circuit", "Parallel circuit", "Equivalent resistance", "Joule heating"],
            quizTitle: "Series & Parallel Circuits Quiz",
            lesson: {
              title: "Series and Parallel Resistor Combinations",
              estimatedMinutes: 12,
              contentMarkdown: `## Resistors in Series

When resistors $R_1, R_2, R_3$ are connected end-to-end:
- The **same current** $I$ flows through every resistor.
- The total potential difference divides across them: $V = V_1 + V_2 + V_3$.
- Equivalent resistance:

$$R_s = R_1 + R_2 + R_3$$

## Resistors in Parallel

When resistors are connected across the same two junction points:
- The **same potential difference** $V$ exists across every resistor.
- The total current splits into branches: $I = I_1 + I_2 + I_3$.
- Equivalent resistance:

$$\\frac{1}{R_p} = \\frac{1}{R_1} + \\frac{1}{R_2} + \\frac{1}{R_3}$$

\`\`\`mermaid
flowchart LR
  S["Battery (+)"] --> J1(("Junction A"))
  J1 -->|"Branch 1: R1"| J2(("Junction B"))
  J1 -->|"Branch 2: R2"| J2
  J2 --> N["Battery (-)"]
\`\`\`

Notice that $R_p$ is always **smaller** than the smallest individual resistor!

## Why Household Appliances Are Wired in Parallel

1. Each appliance receives the full mains voltage ($220\\text{ V}$).
2. Each appliance has its own switch—turning off one bulb does not switch off the rest of the room.
3. If one appliance fails, the other branches continue working normally.`,
              resources: [
                {
                  provider: "Khan Academy",
                  title: "Series and parallel resistors",
                  url: "https://www.khanacademy.org/science/in-in-class10th-physics",
                },
              ],
            },
            questions: [
              {
                prompt: "Three resistors of 2 Ω, 3 Ω, and 6 Ω are connected in parallel. What is the equivalent resistance?",
                options: ["11 Ω", "1 Ω", "3.6 Ω", "0.5 Ω"],
                correctIndex: 1,
                explanation: "1/Rp = 1/2 + 1/3 + 1/6 = 3/6 + 2/6 + 1/6 = 6/6 = 1, so Rp = 1 Ω.",
              },
              {
                prompt: "In a series combination of resistors, which physical quantity remains the same through every resistor?",
                options: ["Potential difference", "Electric current", "Power dissipated", "Resistance"],
                correctIndex: 1,
                explanation: "There is only a single path for charge flow in series, so current I is identical.",
              },
              {
                prompt: "What happens if one bulb in a string of bulbs connected in series fuses?",
                options: [
                  "All other bulbs glow brighter",
                  "The circuit breaks and all bulbs go off",
                  "Only the next bulb goes off",
                  "Current doubles in the circuit",
                ],
                correctIndex: 1,
                explanation: "A single open break in a series loop stops current everywhere in that loop.",
              },
              {
                prompt: "What is the maximum resistance achievable using four resistors each of 1/2 Ω?",
                options: ["2 Ω", "1/8 Ω", "1 Ω", "4 Ω"],
                correctIndex: 0,
                explanation: "Maximum resistance comes from connecting them in series: 4 × (1/2) = 2 Ω.",
              },
            ],
          },
        ],
      },
    ],
  },
];
