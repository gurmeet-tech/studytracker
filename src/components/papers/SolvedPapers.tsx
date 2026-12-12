"use client";

import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import type { SolvedCategory, SolvedQuestion } from "@/lib/solved-papers";
import styles from "./SolvedPapers.module.css";

type FilterId = "all" | SolvedCategory;

interface MathJaxApi {
  typesetPromise?: (elements?: Element[]) => Promise<void>;
  startup?: { promise?: Promise<unknown> };
  tex?: Record<string, unknown>;
  svg?: Record<string, unknown>;
}

declare global {
  interface Window {
    MathJax?: MathJaxApi;
  }
}

let mathJaxPromise: Promise<void> | null = null;

function loadMathJax(): Promise<void> {
  if (typeof window === "undefined") return Promise.resolve();
  if (window.MathJax?.typesetPromise) return Promise.resolve();
  if (mathJaxPromise) return mathJaxPromise;

  mathJaxPromise = new Promise((resolve, reject) => {
    window.MathJax = {
      tex: {
        inlineMath: [
          ["$", "$"],
          ["\\(", "\\)"],
        ],
        displayMath: [
          ["$$", "$$"],
          ["\\[", "\\]"],
        ],
      },
      svg: { fontCache: "global" },
    };

    const existing = document.querySelector<HTMLScriptElement>("script[data-tracko-mathjax]");
    const finish = () => {
      const startup = window.MathJax?.startup?.promise;
      if (startup) {
        startup.then(() => resolve()).catch(reject);
      } else {
        resolve();
      }
    };

    if (existing) {
      if (window.MathJax?.typesetPromise) {
        resolve();
        return;
      }
      existing.addEventListener("load", finish, { once: true });
      existing.addEventListener("error", () => reject(new Error("MathJax failed to load")), {
        once: true,
      });
      return;
    }

    const script = document.createElement("script");
    script.src = "https://cdn.jsdelivr.net/npm/mathjax@3/es5/tex-svg.js";
    script.async = true;
    script.dataset.trackoMathjax = "true";
    script.addEventListener("load", finish, { once: true });
    script.addEventListener("error", () => reject(new Error("MathJax failed to load")), {
      once: true,
    });
    document.head.appendChild(script);
  });

  return mathJaxPromise;
}

const CATEGORY_LABEL: Record<SolvedCategory, string> = {
  mcq: "MCQ / Assertion-Reason",
  subjective: "Subjective",
  case: "Case study",
};

const FILTERS: Array<{ id: FilterId; label: string; short: string }> = [
  { id: "all", label: "All questions", short: "All" },
  { id: "mcq", label: "MCQs & A/R", short: "MCQ" },
  { id: "subjective", label: "Sec B & C", short: "Subjective" },
  { id: "case", label: "Case studies", short: "Case" },
];

function escapeMathHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/&lt;br\s*\/?&gt;/gi, "<br />");
}

function MathText({ value, className = "" }: { value: string; className?: string }) {
  return (
    <div
      className={`${styles.mathText} ${className}`.trim()}
      dangerouslySetInnerHTML={{ __html: escapeMathHtml(value) }}
    />
  );
}

export function SolvedPapers({ questions }: { questions: SolvedQuestion[] }) {
  const [activeFilter, setActiveFilter] = useState<FilterId>("all");
  const [query, setQuery] = useState("");
  const deferredQuery = useDeferredValue(query);
  const [openIds, setOpenIds] = useState<Set<string>>(() => new Set(["q1"]));
  const mathRootRef = useRef<HTMLDivElement>(null);

  const counts = useMemo(
    () => ({
      all: questions.length,
      mcq: questions.filter((question) => question.category === "mcq").length,
      subjective: questions.filter((question) => question.category === "subjective").length,
      case: questions.filter((question) => question.category === "case").length,
    }),
    [questions],
  );

  const visibleQuestions = useMemo(() => {
    const search = deferredQuery.trim().toLowerCase();
    return questions.filter((question) => {
      if (activeFilter !== "all" && question.category !== activeFilter) return false;
      if (!search) return true;
      return [question.label, question.title, question.question, question.answer, question.solution]
        .join(" ")
        .toLowerCase()
        .includes(search);
    });
  }, [activeFilter, deferredQuery, questions]);

  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(() => {
      loadMathJax()
        .then(() => {
          const bodies = mathRootRef.current?.querySelectorAll<HTMLElement>("[data-math-body]");
          if (!active || !bodies?.length) return;
          return window.MathJax?.typesetPromise?.(Array.from(bodies));
        })
        .catch((error) => {
          if (active) console.warn("[papers] MathJax could not be loaded.", error);
        });
    }, 0);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [activeFilter, deferredQuery, openIds]);

  function toggleQuestion(id: string) {
    setOpenIds((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function expandAll() {
    setOpenIds(new Set(visibleQuestions.map((question) => question.id)));
  }

  function collapseAll() {
    setOpenIds(new Set());
  }

  return (
    <article className={`card ${styles.paperCard}`} aria-label="Solved papers">
      <div className={styles.paperTop}>
        <div className={styles.paperIntro}>
          <div className={styles.paperBadges}>
            <span className="badge badge-blue">{questions.length} questions</span>
            <span className="badge">Full solutions</span>
          </div>
          <h2 className={styles.paperTitle}>Deepak Revision Model Test Paper - 1</h2>
          <p className={styles.paperDescription}>
            Complete questions, final answers and step-by-step solutions for revision. Pick a
            section, search by topic, or open the whole paper for a final review.
          </p>
        </div>

        <div className={styles.paperSummary} aria-label="Paper summary">
          <div>
            <strong>{counts.mcq}</strong>
            <span>MCQ / A-R</span>
          </div>
          <div>
            <strong>{counts.subjective}</strong>
            <span>Subjective</span>
          </div>
          <div>
            <strong>{counts.case}</strong>
            <span>Case studies</span>
          </div>
        </div>
      </div>

      <div className={styles.toolbar}>
        <div className={styles.filters} role="group" aria-label="Filter solved questions">
          {FILTERS.map((filter) => (
            <button
              key={filter.id}
              type="button"
              className={`${styles.filterButton}${
                activeFilter === filter.id ? ` ${styles.filterButtonActive}` : ""
              }`}
              onClick={() => setActiveFilter(filter.id)}
              aria-pressed={activeFilter === filter.id}
              title={filter.label}
            >
              <span>{filter.short}</span>
              <span className={styles.filterCount}>{counts[filter.id]}</span>
            </button>
          ))}
        </div>

        <div className={styles.toolbarRight}>
          <label className={styles.search}>
            <Icon name="search" size={15} />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search a question or topic"
              aria-label="Search solved questions"
            />
            {query ? (
              <button
                type="button"
                className={styles.searchClear}
                onClick={() => setQuery("")}
                aria-label="Clear search"
              >
                <Icon name="close" size={13} />
              </button>
            ) : null}
          </label>

          <div className={styles.actions}>
            <Button
              variant="secondary"
              size="sm"
              onClick={expandAll}
              disabled={visibleQuestions.length === 0}
            >
              <Icon name="plus" size={14} />
              Expand all
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={collapseAll}
              disabled={openIds.size === 0}
            >
              <Icon name="minus" size={14} />
              Collapse all
            </Button>
          </div>
        </div>
      </div>

      <div className={styles.listMeta} aria-live="polite">
        <span>
          Showing <strong>{visibleQuestions.length}</strong> of {questions.length} questions
        </span>
        <span className={styles.listHint}>
          {query.trim() ? "Search results" : "Tap a question to reveal its answer"}
        </span>
      </div>

      <div className={styles.list} ref={mathRootRef}>
        {visibleQuestions.map((question) => {
          const isOpen = openIds.has(question.id);
          const bodyId = `solved-${question.id}-body`;

          return (
            <article
              key={question.id}
              className={`${styles.item}${isOpen ? ` ${styles.itemOpen}` : ""}`}
            >
              <button
                type="button"
                className={styles.trigger}
                onClick={() => toggleQuestion(question.id)}
                aria-expanded={isOpen}
                aria-controls={bodyId}
              >
                <span className={styles.questionNumber}>{question.label}</span>
                <span className={styles.questionMain}>
                  <span className={styles.questionTitle}>{question.title}</span>
                  <span className={styles.questionCategory}>
                    {CATEGORY_LABEL[question.category]}
                  </span>
                </span>
                <span className={styles.chevron} aria-hidden="true">
                  <Icon name="chevron-down" size={16} />
                </span>
              </button>

              {isOpen ? (
                <div id={bodyId} className={styles.body} data-math-body="true">
                  <div className={styles.questionBlock}>
                    <span className={styles.blockLabel}>Question</span>
                    <MathText value={question.question} />
                  </div>

                  <div className={styles.answerBlock}>
                    <span className={styles.answerIcon} aria-hidden="true">
                      <Icon name="check" size={14} />
                    </span>
                    <div className={styles.answerContent}>
                      <span className={styles.answerLabel}>Final answer</span>
                      <MathText value={question.answer} />
                    </div>
                  </div>

                  <div className={styles.solutionBlock}>
                    <span className={styles.solutionLabel}>Step-by-step solution</span>
                    <MathText value={question.solution} />
                  </div>
                </div>
              ) : null}
            </article>
          );
        })}

        {visibleQuestions.length === 0 ? (
          <div className={styles.empty}>
            <span className={styles.emptyIcon} aria-hidden="true">
              <Icon name="search" size={18} />
            </span>
            <strong>No questions match that search.</strong>
            <span>Try a topic like &quot;matrix&quot;, &quot;probability&quot; or &quot;integral&quot;.</span>
            <Button variant="secondary" size="sm" onClick={() => setQuery("")}>
              Clear search
            </Button>
          </div>
        ) : null}
      </div>
    </article>
  );
}
