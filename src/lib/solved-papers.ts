export type SolvedCategory = "mcq" | "subjective" | "case";

export interface SolvedQuestion {
  id: string;
  category: SolvedCategory;
  label: string;
  title: string;
  question: string;
  answer: string;
  solution: string;
}

export const SOLVED_PAPER_META = {
  title: "Deepak Revision Model Test Paper - 1",
  subject: "Class 12 Mathematics",
  description:
    "Covers Q1-Q38 across MCQs, Assertion-Reason, Short/Long Answers, and Case Studies.",
} as const;

export const SOLVED_PAPER_1: SolvedQuestion[] = [
  {
    id: "q1",
    category: "mcq",
    label: "Q1 (MCQ)",
    title: "Derivative of y = log(sin e^x)",
    question:
      "If $y = \\log(\\sin e^x)$, then $\\frac{dy}{dx}$ is equal to: (a) $\\frac{1}{\\sin(e^x)}$ (b) $\\cot(e^x)\\cdot e^x$ (c) $\\frac{e^x}{\\sin(e^x)}$ (d) none of these",
    answer: "(b) $\\cot(e^x)\\cdot e^x$",
    solution:
      "$$\\frac{dy}{dx} = \\frac{1}{\\sin(e^x)} \\cdot \\frac{d}{dx}(\\sin e^x) = \\frac{1}{\\sin(e^x)} \\cdot \\cos(e^x) \\cdot e^x = \\cot(e^x)\\cdot e^x$$",
  },
  {
    id: "q2",
    category: "mcq",
    label: "Q2 (MCQ)",
    title: "Principal value of sin⁻¹(-1/√2)",
    question:
      "The principal value of $\\sin^{-1}\\left(\\frac{-1}{\\sqrt{2}}\\right)$ is: (a) $\\frac{\\pi}{4}$ (b) $\\frac{-\\pi}{3}$ (c) $\\frac{-\\pi}{4}$ (d) $\\frac{\\pi}{3}$",
    answer: "(c) $\\frac{-\\pi}{4}$",
    solution:
      "Since $\\sin\\left(-\\frac{\\pi}{4}\\right) = -\\frac{1}{\\sqrt{2}}$ and $-\\frac{\\pi}{4} \\in \\left[-\\frac{\\pi}{2}, \\frac{\\pi}{2}\\right]$, the principal value is $-\\frac{\\pi}{4}$.",
  },
  {
    id: "q3",
    category: "mcq",
    label: "Q3 (MCQ)",
    title: "Matrix X from 2X + Y and 2X - Y",
    question:
      "If $2X + Y = \\begin{bmatrix} 1 & 0 \\\\ -3 & 2 \\end{bmatrix}$ and $2X - Y = \\begin{bmatrix} 3 & 4 \\\\ -1 & 2 \\end{bmatrix}$, then $X$ is: (a) $\\begin{bmatrix} 2 & 2 \\\\ -2 & 2 \\end{bmatrix}$ (b) $\\begin{bmatrix} 1 & 1 \\\\ -1 & 1 \\end{bmatrix}$ (c) $\\begin{bmatrix} 1 & 2 \\\\ 2 & 2 \\end{bmatrix}$ (d) $\\begin{bmatrix} 2 & 1 \\\\ 1 & 1 \\end{bmatrix}$",
    answer: "(b) $\\begin{bmatrix} 1 & 1 \\\\ -1 & 1 \\end{bmatrix}$",
    solution:
      "Adding both equations: $4X = \\begin{bmatrix} 4 & 4 \\\\ -4 & 4 \\end{bmatrix} \\implies X = \\frac{1}{4}\\begin{bmatrix} 4 & 4 \\\\ -4 & 4 \\end{bmatrix} = \\begin{bmatrix} 1 & 1 \\\\ -1 & 1 \\end{bmatrix}$.",
  },
  {
    id: "q4",
    category: "mcq",
    label: "Q4 (MCQ)",
    title: "Determinant equation for x",
    question:
      "If $\\begin{vmatrix} 3 & x \\\\ x & 1 \\end{vmatrix} = \\begin{vmatrix} 3 & 2 \\\\ 4 & 1 \\end{vmatrix}$, then $x$ is equal to: (a) $2$ (b) $-2$ (c) $\\pm 2\\sqrt{2}$ (d) $0$",
    answer: "(c) $\\pm 2\\sqrt{2}$",
    solution:
      "$$3 - x^2 = 3(1) - 2(4) = -5 \\implies x^2 = 8 \\implies x = \\pm 2\\sqrt{2}$$",
  },
  {
    id: "q5",
    category: "mcq",
    label: "Q5 (MCQ)",
    title: "Continuity of piecewise function at x = 5",
    question:
      "Find the value of $k$ for which $f(x) = \\begin{cases} kx + 1, & x \\le 5 \\\\ 3x - 5, & x > 5 \\end{cases}$ is continuous at $x = 5$. (a) $\\frac{5}{9}$ (b) $\\frac{2}{9}$ (c) $\\frac{9}{5}$ (d) $\\frac{2}{5}$",
    answer: "(c) $\\frac{9}{5}$",
    solution:
      "For continuity at $x = 5$: $5k + 1 = 3(5) - 5 = 10 \\implies 5k = 9 \\implies k = \\frac{9}{5}$.",
  },
  {
    id: "q6",
    category: "mcq",
    label: "Q6 (MCQ)",
    title: "Increasing nature of f(x) = x³ - 3x² + 3x - 100",
    question:
      "The function $f(x) = x^3 - 3x^2 + 3x - 100$ is: (a) strictly increasing on $\\mathbb{R}$ (b) strictly decreasing on $\\mathbb{R}$ (c) increasing on $\\mathbb{R}$ (d) neither increasing nor decreasing",
    answer: "(c) increasing on $\\mathbb{R}$",
    solution:
      "$$f'(x) = 3x^2 - 6x + 3 = 3(x - 1)^2 \\ge 0 \\text{ for all } x \\in \\mathbb{R}$$ Hence, $f(x)$ is increasing on $\\mathbb{R}$.",
  },
  {
    id: "q7",
    category: "mcq",
    label: "Q7",
    title: "Evaluate determinant with x, x+1, x-1, x",
    question:
      "Evaluate $\\begin{vmatrix} x & x+1 \\\\ x-1 & x \\end{vmatrix}$.",
    answer: "$1$",
    solution:
      "$$x(x) - (x+1)(x-1) = x^2 - (x^2 - 1) = 1$$",
  },
  {
    id: "q8",
    category: "mcq",
    label: "Q8 (MCQ)",
    title: "Direction cosines of i + j - 2k",
    question:
      "Find the direction cosines of $\\hat{i} + \\hat{j} - 2\\hat{k}$. (a) $\\frac{1}{\\sqrt{6}}, \\frac{1}{\\sqrt{6}}, \\frac{-2}{\\sqrt{6}}$ (b) $\\frac{1}{\\sqrt{6}}, \\frac{-1}{\\sqrt{6}}, \\frac{2}{\\sqrt{6}}$ (c) $\\frac{-1}{\\sqrt{6}}, \\frac{1}{\\sqrt{6}}, \\frac{2}{\\sqrt{6}}$ (d) none of these",
    answer: "(a) $\\frac{1}{\\sqrt{6}}, \\frac{1}{\\sqrt{6}}, \\frac{-2}{\\sqrt{6}}$",
    solution:
      "Magnitude is $\\sqrt{1^2 + 1^2 + (-2)^2} = \\sqrt{6}$, so direction cosines are $\\frac{1}{\\sqrt{6}}, \\frac{1}{\\sqrt{6}}, \\frac{-2}{\\sqrt{6}}$.",
  },
  {
    id: "q9",
    category: "mcq",
    label: "Q9",
    title: "Derivative of x² with respect to x³",
    question: "Find the derivative of $x^2$ with respect to $x^3$.",
    answer: "$\\frac{2}{3x}$",
    solution:
      "$$\\frac{d(x^2)/dx}{d(x^3)/dx} = \\frac{2x}{3x^2} = \\frac{2}{3x}$$",
  },
  {
    id: "q10",
    category: "mcq",
    label: "Q10 (MCQ)",
    title: "Rate of change of perimeter of a circle",
    question:
      "The radius of a circle is increasing uniformly at the rate of $0.7\\text{ cm/sec}$. The rate of increase of its perimeter is: (a) $4.4\\text{ cm/sec}$ (b) $4.2\\text{ cm/sec}$ (c) $2.2\\text{ cm/sec}$ (d) $2.4\\text{ cm/sec}$",
    answer: "(a) $4.4\\text{ cm/sec}$",
    solution:
      "$$\\frac{dP}{dt} = 2\\pi\\frac{dr}{dt} = 2\\left(\\frac{22}{7}\\right)(0.7) = 4.4\\text{ cm/sec}$$",
  },
  {
    id: "q11",
    category: "mcq",
    label: "Q11 (MCQ)",
    title: "Integral of dx / (x² + 2x + 2)",
    question:
      "Find $\\int \\frac{dx}{x^2 + 2x + 2}$. (a) $\\tan^{-1}(x+1) + c$ (b) $\\tan^{-1}(x-1) + c$ (c) $\\cot^{-1}(x+1) + c$ (d) none of these",
    answer: "(a) $\\tan^{-1}(x+1) + c$",
    solution:
      "$$\\int \\frac{dx}{(x+1)^2 + 1^2} = \\tan^{-1}(x+1) + c$$",
  },
  {
    id: "q12",
    category: "mcq",
    label: "Q12 (MCQ)",
    title: "Area bounded by circle x² + y² = 1",
    question:
      "The area of the region bounded by the circle $x^2 + y^2 = 1$ is: (a) $2\\pi$ sq. units (b) $3\\pi$ sq. units (c) $4\\pi$ sq. units (d) $1\\pi$ sq. units",
    answer: "(d) $1\\pi$ sq. units",
    solution:
      "For a circle of radius $r = 1$, $\\text{Area} = \\pi r^2 = \\pi(1)^2 = \\pi$ sq. units.",
  },
  {
    id: "q13",
    category: "mcq",
    label: "Q13",
    title: "Value of (a·i)i + (a·j)j + (a·k)k",
    question:
      "Find the value of $(\\vec{a}\\cdot\\hat{i})\\hat{i} + (\\vec{a}\\cdot\\hat{j})\\hat{j} + (\\vec{a}\\cdot\\hat{k})\\hat{k}$.",
    answer: "$\\vec{a}$",
    solution:
      "For $\\vec{a} = a_1\\hat{i} + a_2\\hat{j} + a_3\\hat{k}$, the dot products give $a_1\\hat{i} + a_2\\hat{j} + a_3\\hat{k} = \\vec{a}$.",
  },
  {
    id: "q14",
    category: "mcq",
    label: "Q14 (MCQ)",
    title: "Order of differential equation of circles of given radius a",
    question:
      "Find the order of the differential equation of all circles of given radius $a$. (a) $1$ (b) $2$ (c) $3$ (d) $4$",
    answer: "(b) $2$",
    solution:
      "$(x - h)^2 + (y - k)^2 = a^2$ has $2$ arbitrary constants ($h$ and $k$), so the order is $2$.",
  },
  {
    id: "q15",
    category: "mcq",
    label: "Q15",
    title: "General solution of dy/dx = tan x",
    question:
      "Find the general solution of the differential equation $\\frac{dy}{dx} = \\tan x$.",
    answer: "$y = \\log|\\sec x| + C$",
    solution: "$$y = \\int \\tan x\\,dx = \\log|\\sec x| + C$$",
  },
  {
    id: "q16",
    category: "mcq",
    label: "Q16 (MCQ)",
    title: "Direction cosines of line equally inclined to axes",
    question:
      "Find the direction cosines of a line which makes equal angles with the coordinate axes. (a) $\\frac{1}{\\sqrt{3}}, \\frac{1}{\\sqrt{3}}, \\frac{1}{\\sqrt{3}}$ (b) $\\frac{-1}{\\sqrt{3}}, \\frac{-1}{\\sqrt{3}}, \\frac{-1}{\\sqrt{3}}$ (c) $\\frac{1}{3}, \\frac{1}{3}, \\frac{1}{3}$ (d) $\\pm\\frac{1}{\\sqrt{3}}, \\pm\\frac{1}{\\sqrt{3}}, \\pm\\frac{1}{\\sqrt{3}}$",
    answer:
      "(d) $\\pm\\frac{1}{\\sqrt{3}}, \\pm\\frac{1}{\\sqrt{3}}, \\pm\\frac{1}{\\sqrt{3}}$",
    solution:
      "Since $l = m = n$ and $l^2 + m^2 + n^2 = 1$, $3l^2 = 1 \\implies l = m = n = \\pm\\frac{1}{\\sqrt{3}}$.",
  },
  {
    id: "q17",
    category: "mcq",
    label: "Q17 (MCQ)",
    title: "Even prime number on each die",
    question:
      "A pair of dice is rolled. Find the probability of getting an even prime number on each die. (a) $\\frac{1}{6}$ (b) $\\frac{1}{36}$ (c) $\\frac{5}{36}$ (d) $\\frac{1}{12}$",
    answer: "(b) $\\frac{1}{36}$",
    solution:
      "The only even prime number on a die is $2$. Thus $P(2, 2) = \\frac{1}{6} \\times \\frac{1}{6} = \\frac{1}{36}$.",
  },
  {
    id: "q18",
    category: "mcq",
    label: "Q18",
    title: "Independent events A and B: find p",
    question:
      "Let $A$ and $B$ be independent events with $P(A) = p$ and $P(B) = 2p$. If the probability that exactly one of $A$ and $B$ occurs is $\\frac{5}{9}$, find $p$.",
    answer: "$p = \\frac{1}{3}$ or $\\frac{5}{12}$",
    solution:
      "$$P(A)P(B') + P(A')P(B) = p(1 - 2p) + (1 - p)(2p) = 3p - 4p^2 = \\frac{5}{9}$$ Solving $36p^2 - 27p + 5 = 0$ gives $p = \\frac{1}{3}, \\frac{5}{12}$.",
  },
  {
    id: "q19",
    category: "mcq",
    label: "Q19 (Assertion-Reason)",
    title: "Integral of √x (3x² + 2x + 3)",
    question:
      "Assertion (A): $\\int \\sqrt{x}(3x^2 + 2x + 3)\\,dx = \\frac{6}{7}x^{7/2} + \\frac{4}{5}x^{5/2} + 2x^{3/2} + c$. Reason (R): $\\int x^n\\,dx = \\frac{x^{n+1}}{n+1} + c$ for $n \\ne -1$.",
    answer: "(a) Both A and R are true and R is the correct explanation of A.",
    solution:
      "Expanding $\\sqrt{x}(3x^2 + 2x + 3) = 3x^{5/2} + 2x^{3/2} + 3x^{1/2}$ and applying the power rule in (R) gives the exact expression in (A).",
  },
  {
    id: "q20",
    category: "mcq",
    label: "Q20 (Assertion-Reason)",
    title: "Direction cosines for equal angles with axes",
    question:
      "Assertion (A): If a vector makes equal angles with the coordinate axes, then its direction cosines are $\\pm\\left(\\frac{1}{\\sqrt{3}}, \\frac{1}{\\sqrt{3}}, \\frac{1}{\\sqrt{3}}\\right)$. Reason (R): Direction cosines of a vector making angles $\\alpha, \\beta, \\gamma$ with positive axes are $\\cos\\alpha, \\cos\\beta, \\cos\\gamma$.",
    answer: "(a) Both A and R are true and R is the correct explanation of A.",
    solution:
      "Using $l = m = n$ and $l^2 + m^2 + n^2 = 1$ gives $l = m = n = \\pm\\frac{1}{\\sqrt{3}}$.",
  },
  {
    id: "q21",
    category: "subjective",
    label: "Q21 (Sec B)",
    title: "Find 2A + B",
    question:
      "If $A = \\begin{bmatrix} 2 & 4 \\\\ 3 & 2 \\end{bmatrix}$ and $B = \\begin{bmatrix} 1 & 3 \\\\ -2 & 5 \\end{bmatrix}$, find $2A + B$.",
    answer: "$\\begin{bmatrix} 5 & 11 \\\\ 4 & 9 \\end{bmatrix}$",
    solution:
      "$$2A + B = \\begin{bmatrix} 4 & 8 \\\\ 6 & 4 \\end{bmatrix} + \\begin{bmatrix} 1 & 3 \\\\ -2 & 5 \\end{bmatrix} = \\begin{bmatrix} 5 & 11 \\\\ 4 & 9 \\end{bmatrix}$$",
  },
  {
    id: "q22",
    category: "subjective",
    label: "Q22 (Sec B)",
    title: "Differentiate tan⁻¹(sin x / (1 + cos x)) OR parametric curve",
    question:
      "(a) Differentiate $\\tan^{-1}\\left(\\frac{\\sin x}{1 + \\cos x}\\right)$ with respect to $x$. OR (b) Find $\\frac{dy}{dx}$ if $x = a(1 + \\cos\\theta)$ and $y = a(\\theta + \\sin\\theta)$.",
    answer:
      "(a) $\\frac{1}{2}$ | (b) $-\\frac{1 + \\cos\\theta}{\\sin\\theta}$ (or $-\\cot\\frac{\\theta}{2}$)",
    solution:
      "(a) $\\frac{\\sin x}{1 + \\cos x} = \\tan\\frac{x}{2} \\implies y = \\frac{x}{2} \\implies \\frac{dy}{dx} = \\frac{1}{2}$.<br>(b) $\\frac{dy}{dx} = \\frac{dy/d\\theta}{dx/d\\theta} = \\frac{a(1 + \\cos\\theta)}{-a\\sin\\theta} = -\\frac{1 + \\cos\\theta}{\\sin\\theta}$.",
  },
  {
    id: "q23",
    category: "subjective",
    label: "Q23 (Sec B)",
    title: "Feasible region for x - y ≤ 2, x + y ≤ 4, x, y ≥ 0",
    question:
      "Draw the graph of the inequalities $x - y \\le 2$, $x + y \\le 4$, and $x \\ge 0, y \\ge 0$ and shade the solution region.",
    answer:
      "Quadrilateral with vertices $(0, 0), (2, 0), (3, 1), (0, 4)$ in the first quadrant",
    solution:
      "Plot $x - y = 2$ through $(2,0), (0,-2)$ and $x + y = 4$ through $(4,0), (0,4)$. They intersect at $(3,1)$. Shade the common first-quadrant region containing $(0,0)$.",
  },
  {
    id: "q24",
    category: "subjective",
    label: "Q24 (Sec B)",
    title: "Integrate tan⁻¹(x)/(1+x²) OR ∫₀^(π/4) sin 2x dx",
    question:
      "(a) Find $\\int \\frac{\\tan^{-1} x}{1 + x^2}\\,dx$. OR (b) Evaluate $\\int_{0}^{\\pi/4} \\sin 2x\\,dx$.",
    answer: "(a) $\\frac{(\\tan^{-1} x)^2}{2} + C$ | (b) $\\frac{1}{2}$",
    solution:
      "(a) Let $t = \\tan^{-1}x \\implies \\int t\\,dt = \\frac{t^2}{2} + C$.<br>(b) $\\left[-\\frac{\\cos 2x}{2}\\right]_{0}^{\\pi/4} = -\\frac{1}{2}(0 - 1) = \\frac{1}{2}$.",
  },
  {
    id: "q25",
    category: "subjective",
    label: "Q25 (Sec B)",
    title: "Conditional probability P(A|B)",
    question:
      "If $P(A) = \\frac{7}{13}$, $P(B) = \\frac{9}{13}$ and $P(A \\cup B) = \\frac{12}{13}$, evaluate $P(A \\mid B)$.",
    answer: "$\\frac{4}{9}$",
    solution:
      "$$P(A \\cap B) = \\frac{7}{13} + \\frac{9}{13} - \\frac{12}{13} = \\frac{4}{13} \\implies P(A \\mid B) = \\frac{4/13}{9/13} = \\frac{4}{9}$$",
  },
  {
    id: "q26",
    category: "subjective",
    label: "Q26 (Sec C)",
    title: "Similarity of triangles is an equivalence relation",
    question:
      "Show that the relation $R$ in the set $A$ of all triangles in a plane given by $R = \\{(T_1, T_2) : T_1 \\text{ is similar to } T_2\\}$ is an equivalence relation.",
    answer: "Proved: Reflexive, Symmetric, and Transitive",
    solution:
      "Every triangle is similar to itself (reflexive); $T_1 \\sim T_2 \\implies T_2 \\sim T_1$ (symmetric); and $T_1 \\sim T_2, T_2 \\sim T_3 \\implies T_1 \\sim T_3$ (transitive).",
  },
  {
    id: "q27",
    category: "subjective",
    label: "Q27 (Sec C)",
    title: "Inverse trigonometric identities and evaluation",
    question:
      "(a) Evaluate $\\tan^{-1}(-x) - \\tan^{-1}\\left(\\frac{1}{x}\\right)$ for $x > 0$ and $x < 0$. OR (b) Find the value of $\\tan\\left(\\sin^{-1}\\frac{3}{5} + \\cot^{-1}\\frac{3}{2}\\right)$.",
    answer:
      "(a) $-\\frac{\\pi}{2}$ for $x > 0$; $\\frac{\\pi}{2}$ for $x < 0$ | (b) $\\frac{17}{6}$",
    solution:
      "(a) $-\\tan^{-1}x - \\tan^{-1}\\frac{1}{x} = -\\left(\\tan^{-1}x + \\tan^{-1}\\frac{1}{x}\\right) = \\mp\\frac{\\pi}{2}$.<br>(b) $\\tan\\left(\\tan^{-1}\\frac{3}{4} + \\tan^{-1}\\frac{2}{3}\\right) = \\frac{3/4 + 2/3}{1 - (3/4)(2/3)} = \\frac{17}{6}$.",
  },
  {
    id: "q28",
    category: "subjective",
    label: "Q28 (Sec C)",
    title: "Differentiate (log x)^(log x) w.r.t. x",
    question:
      "Differentiate $(\\log x)^{\\log x}$ with respect to $x$, where $x > 1$.",
    answer: "$(\\log x)^{\\log x}\\left[\\frac{1 + \\log(\\log x)}{x}\\right]$",
    solution:
      "Take log: $\\log y = \\log x \\cdot \\log(\\log x)$. Differentiating gives $\\frac{1}{y}\\frac{dy}{dx} = \\frac{1 + \\log(\\log x)}{x}$.",
  },
  {
    id: "q29",
    category: "subjective",
    label: "Q29 (Sec C)",
    title: "Area of triangle ABC in 3D",
    question:
      "Find the area of a triangle having points $A(2, -1, 1)$, $B(1, -3, -5)$ and $C(3, -4, -4)$.",
    answer: "$\\frac{\\sqrt{210}}{2}$ sq. units",
    solution:
      "$\\vec{AB} = -\\hat{i} - 2\\hat{j} - 6\\hat{k}$, $\\vec{AC} = \\hat{i} - 3\\hat{j} - 5\\hat{k}$. $\\vec{AB} \\times \\vec{AC} = -8\\hat{i} - 11\\hat{j} + 5\\hat{k}$, magnitude $\\sqrt{210}$, so area $= \\frac{\\sqrt{210}}{2}$.",
  },
  {
    id: "q30",
    category: "subjective",
    label: "Q30 (Sec C)",
    title: "Integrate x³/√(1 - x⁸) OR ∫₀¹ sin⁻¹(2x/(1+x²)) dx",
    question:
      "(a) Integrate $\\int \\frac{x^3}{\\sqrt{1 - x^8}}\\,dx$. OR (b) Evaluate $\\int_{0}^{1} \\sin^{-1}\\left(\\frac{2x}{1 + x^2}\\right)dx$.",
    answer: "(a) $\\frac{1}{4}\\sin^{-1}(x^4) + C$ | (b) $\\frac{\\pi}{2} - \\ln 2$",
    solution:
      "(a) Put $t = x^4 \\implies \\frac{1}{4}\\int \\frac{dt}{\\sqrt{1-t^2}} = \\frac{1}{4}\\sin^{-1}(x^4) + C$.<br>(b) Put $x = \\tan\\theta \\implies 2\\int_{0}^{1} \\tan^{-1}x\\,dx = \\frac{\\pi}{2} - \\ln 2$.",
  },
  {
    id: "q31",
    category: "subjective",
    label: "Q31 (Sec C)",
    title: "Minimize Z = x - 2y subject to constraints",
    question:
      "Minimize $Z = x - 2y$ subject to $x - 3y \\le 0$, $2x + 3y \\le 6$, $3x + y \\ge 0$, $x \\ge 0, y \\ge 0$.",
    answer: "Minimum $Z = -4$ at $(0, 2)$",
    solution:
      "Corner points in first quadrant: $(0,0) \\to Z=0$, $(0,2) \\to Z=-4$, $(2, 2/3) \\to Z=2/3$. Minimum value is $-4$ at $(0, 2)$.",
  },
  {
    id: "q32",
    category: "subjective",
    label: "Q32 (Sec C)",
    title: "Solve linear system by matrix method",
    question:
      "(a) Solve: $3x + 2y - 2z = 3,\\; x + 2y + 3z = 6,\\; 2x - y + z = 2$. OR (b) Solve: $x - y + z = 4,\\; 2x + y - 3z = 0,\\; x + y + z = 2$.",
    answer: "(a) $x = 1, y = 1, z = 1$ | (b) $x = 2, y = -1, z = 1$",
    solution:
      "Using $X = A^{-1}B = \\frac{1}{|A|}\\text{adj}(A)B$: (a) $|A|=35 \\implies (1,1,1)$; (b) $|A|=10 \\implies (2,-1,1)$.",
  },
  {
    id: "q33",
    category: "subjective",
    label: "Q33 (Sec C)",
    title: "∫₀^π x/(4 - cos²x) dx OR ∫ dx/√(sin³x sin(x+α))",
    question:
      "(a) Evaluate $\\int_{0}^{\\pi} \\frac{x}{4 - \\cos^2 x}\\,dx$. OR (b) Integrate $\\int \\frac{dx}{\\sqrt{\\sin^3 x \\sin(x + \\alpha)}}$.",
    answer:
      "(a) $\\frac{\\pi^2}{4\\sqrt{3}}$ | (b) $-\\frac{2\\sqrt{\\cot x + \\cot\\alpha}}{\\sqrt{\\sin\\alpha}} + C$",
    solution:
      "(a) Using $f(\\pi - x)$ gives $I = \\pi\\int_{0}^{\\pi/2} \\frac{dx}{4 - \\cos^2 x} = \\frac{\\pi^2}{4\\sqrt{3}}$.<br>(b) Put $u = \\cot x + \\cot\\alpha$ after factoring $\\sin^4 x\\sin\\alpha$.",
  },
  {
    id: "q34",
    category: "subjective",
    label: "Q34 (Sec C)",
    title: "Shortest distance between skew lines OR image of point in line",
    question:
      "(a) Find shortest distance between $\\vec{r} = (\\hat{i}+2\\hat{j}+3\\hat{k}) + \\lambda(\\hat{i}-3\\hat{j}+2\\hat{k})$ and $\\vec{r} = (4\\hat{i}+5\\hat{j}+6\\hat{k}) + \\mu(2\\hat{i}+3\\hat{j}+\\hat{k})$. OR (b) Find image of $P(1, 6, 3)$ in $\\frac{x}{1} = \\frac{y-1}{2} = \\frac{z-2}{3}$.",
    answer: "(a) $\\frac{3}{\\sqrt{19}}$ units | (b) $(1, 0, 7)$",
    solution:
      "(a) $\\frac{|(\\vec{a}_2 - \\vec{a}_1)\\cdot(\\vec{b}_1 \\times \\vec{b}_2)|}{|\\vec{b}_1 \\times \\vec{b}_2|} = \\frac{9}{3\\sqrt{19}} = \\frac{3}{\\sqrt{19}}$.<br>(b) Foot of perpendicular is $F(1,3,5)$, so image is $(1, 0, 7)$.",
  },
  {
    id: "q35",
    category: "subjective",
    label: "Q35 (Sec C)",
    title: "Conditional probability of children OR Bayes' theorem",
    question:
      "(a) A couple has two children: find prob. both are males given at least one is male (i), and both are females given elder is female (ii). OR (b) Operators A (50%), B (30%), C (20%) have defect rates 1%, 5%, 7%: find $P(A|D), P(B|D), P(C|D)$.",
    answer:
      "(a) (i) $\\frac{1}{3}$, (ii) $\\frac{1}{2}$ | (b) $P(A|D)=\\frac{5}{34}, P(B|D)=\\frac{15}{34}, P(C|D)=\\frac{7}{17}$",
    solution:
      "(a) Sample space has 4 outcomes; (i) $1/3$, (ii) $1/2$.<br>(b) $P(D) = 0.005 + 0.015 + 0.014 = 0.034$; divide each branch by $0.034$.",
  },
  {
    id: "q36",
    category: "case",
    label: "Q36 (Case Study)",
    title: "Fund-raising fair (Carry bags ₹20, File covers ₹15, Plates ₹10)",
    question:
      "(a) Funds collected by School A (30 bags, 60 covers, 20 plates). (b) Funds collected by School C (25 bags, 60 covers, 50 plates). (c) Difference of funds between School A and B (40 bags, 50 covers, 40 plates).",
    answer: "(a) ₹1,700 | (b) ₹1,900 | (c) ₹250",
    solution:
      "School A $= \\text{₹}1,700$, School B $= \\text{₹}1,950$, School C $= \\text{₹}1,900$. Difference $|1,700 - 1,950| = \\text{₹}250$.",
  },
  {
    id: "q37",
    category: "case",
    label: "Q37 (Case Study)",
    title: "Open-topped box from 3m × 8m aluminium sheet",
    question:
      "(a) Maximum volume of the box. (b) Dimensions of largest box. (c) Side of square removed.",
    answer:
      "(a) $\\frac{200}{27}\\text{ m}^3$ ($\\approx 7.41\\text{ m}^3$) | (b) $\\frac{20}{3}\\text{ m} \\times \\frac{5}{3}\\text{ m} \\times \\frac{2}{3}\\text{ m}$ | (c) $\\frac{2}{3}\\text{ m}$",
    solution:
      "$V(x) = x(8-2x)(3-2x) = 4x^3 - 22x^2 + 24x$. Setting $V'(x) = 0$ gives $x = \\frac{2}{3}\\text{ m}$ ($V'' < 0$). Max volume $= \\frac{200}{27}\\text{ m}^3$.",
  },
  {
    id: "q38",
    category: "case",
    label: "Q38 (Case Study)",
    title: "Bacterial culture growth (initial 1,00,000)",
    question:
      "(a) Differential equation. (b) Value of $k$ if count increases $10\\%$ in $2$ hours. (c) Time taken to grow from $1,00,000$ to $2,00,000$.",
    answer:
      "(a) $\\frac{dx}{dt} = kx$ | (b) $k = \\frac{1}{2}\\ln\\left(\\frac{11}{10}\\right)$ | (c) $\\frac{2\\ln 2}{\\ln(1.1)} \\approx 14.55\\text{ hours}$",
    solution:
      "From $\\frac{dx}{dt} = kx$, $x(t) = x_0 e^{kt}$. At $t=2$, $e^{2k} = 1.1 \\implies k = \\frac{1}{2}\\ln(1.1)$. Doubling time $t = \\frac{\\ln 2}{k} \\approx 14.55\\text{ h}$.",
  },
];
