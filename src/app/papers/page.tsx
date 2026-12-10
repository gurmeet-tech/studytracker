import type { Metadata } from "next";
import { SolvedPapers } from "@/components/papers/SolvedPapers";
import styles from "@/components/papers/SolvedPapers.module.css";
import { Icon } from "@/components/ui/Icon";
import { SOLVED_PAPER_1, SOLVED_PAPER_META } from "@/lib/solved-papers";

export const metadata: Metadata = {
  title: "Solved Papers | Tracko",
  description:
    "Class 12 Mathematics solved model papers with complete questions, final answers and step-by-step solutions.",
};

export default function PapersPage() {
  return (
    <main className="page">
      <div className="container">
        <div className={`between ${styles.heroHead}`}>
          <div>
            <span className="eyebrow">{SOLVED_PAPER_META.subject}</span>
            <h1 className="page-title">Solved Papers</h1>
            <p className="lead">
              Complete questions, final answers and step-by-step solutions for revision model test
              papers.
            </p>
          </div>
          <div className={styles.heroMeta}>
            <span className={styles.heroPill}>
              <Icon name="papers" size={15} />
              <strong>{SOLVED_PAPER_1.length}</strong> solved questions
            </span>
            <span className={styles.heroPill}>
              <Icon name="check" size={15} />
              Answers + steps
            </span>
          </div>
        </div>

        <SolvedPapers questions={SOLVED_PAPER_1} />
      </div>
    </main>
  );
}
