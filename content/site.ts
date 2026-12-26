/**
 * Everything the visitor reads lives in this file.
 * Text fields accept LaTeX between $ signs (use $$ for a displayed equation).
 * In TypeScript strings a backslash is written twice: "$\\kappa$".
 *
 * Step 2 (admin panel) will load the same shapes from MongoDB.
 */

export type Programme = {
  id: string
  name: string
  subjects: string[]
  /** Drawing on the left page. */
  sketch: "newton" | "parabola" | "region" | "stock"
  idea: { title: string; equation: string; text: string }
}

export type Milestone = { period: string; title: string; place: string; note?: string }

export type Note = {
  title: string
  body?: string
  /** Dated notes are updates. Undated notes always stay on the board. */
  date?: string
  colour: "yellow" | "pink" | "blue"
}

export type Paper = {
  id: string
  title: string
  authors: string[]
  year: number
  venue: string
  topics: string[]
  abstract: string
  links?: { label: string; href: string }[]
}

export const site = {
  /** While true, search engines are asked not to list the site. */
  draft: true,

  url: "https://example.com",
  name: "Nidhi Tyagi",
  role: "Assistant Professor of Mathematics",
  /** The part between == marks is highlighted. */
  intro:
    "I teach engineering mathematics, ==operations research and optimisation== at Echelon Institute of Technology.",
  description:
    "Nidhi Tyagi, Assistant Professor of Mathematics at Echelon Institute of Technology. Engineering mathematics, operations research and optimisation.",

  /** Put a photo in /public and set this to "/nidhi.jpg" to pin it on the notes board. */
  photo: "",
  /** Put the PDF in /public and set this to "/cv.pdf" to show the download button. */
  cv: "",
  /** Leave empty to keep her address off the site. */
  email: "",
  /** Links with an empty href are hidden. */
  links: [
    { label: "LinkedIn", href: "" },
    { label: "Google Scholar", href: "" },
  ],
}

export const programmes: Programme[] = [
  {
    id: "btech",
    name: "B.Tech",
    subjects: ["Engineering Mathematics", "Applied Mathematics", "Computational Methods"],
    sketch: "newton",
    idea: {
      title: "Guess, then follow the tangent",
      equation: "x_{n+1} = x_n - \\frac{f(x_n)}{f'(x_n)}",
      text: "Newton's method turns a hard equation into a few easy steps.",
    },
  },
  {
    id: "polytechnic",
    name: "Polytechnic",
    subjects: ["Mathematics"],
    sketch: "parabola",
    idea: {
      title: "Complete the square",
      equation: "ax^2 + bx + c = a\\left(x + \\frac{b}{2a}\\right)^2 + c - \\frac{b^2}{4a}",
      text: "The turning point of every parabola is hiding in this line.",
    },
  },
  {
    id: "bca",
    name: "BCA",
    subjects: ["Mathematics", "Optimization Techniques"],
    sketch: "region",
    idea: {
      title: "The best answer is at a corner",
      equation: "\\max\\; c^{\\mathsf T}x \\quad \\text{subject to} \\quad Ax \\le b,\\; x \\ge 0",
      text: "If a linear programme has a best answer, one of the corners reaches it.",
    },
  },
  {
    id: "mba",
    name: "MBA",
    subjects: ["Operations Research", "Quantitative Techniques"],
    sketch: "stock",
    idea: {
      title: "How much to order",
      equation: "Q^{*} = \\sqrt{\\frac{2DS}{H}}",
      text: "Demand, cost per order and cost of holding stock settle the order size.",
    },
  },
]

export const journey: Milestone[] = [
  { period: "2022", title: "Bachelor of Science", place: "Chaudhary Charan Singh University, Meerut" },
  { period: "2024", title: "M.Sc. in Mathematics", place: "Chaudhary Charan Singh University, Meerut" },
  {
    period: "Aug 2024 to Jun 2025",
    title: "Lecturer in Mathematics",
    place: "Modern Degree College",
    note: "Taught BCA students.",
  },
  {
    period: "Jun 2025 to Aug 2026",
    title: "Lecturer in Mathematics",
    place: "Adhunik Group of Institutions",
    note: "Taught B.Tech and BCA students.",
  },
  {
    period: "Aug 2026 to now",
    title: "Assistant Professor of Mathematics",
    place: "Echelon Institute of Technology",
    note: "Department of Humanities & Applied Science.",
  },
]

export const training = {
  title: "Certificate course in Operations Research",
  topics: ["Linear programming", "Transportation and assignment", "Inventory models", "Optimisation techniques"],
}

export const notes: Note[] = [
  {
    date: "2026-08",
    title: "Joined Echelon Institute of Technology",
    body: "Teaching mathematics in the Department of Humanities & Applied Science.",
    colour: "yellow",
  },
  { title: "Explain it clearly", colour: "blue" },
  { title: "Treat every question as a problem to solve", colour: "pink" },
  { title: "Be disciplined and responsible", colour: "yellow" },
]

/** The section stays hidden until there is at least one paper. */
export const papers: Paper[] = []
