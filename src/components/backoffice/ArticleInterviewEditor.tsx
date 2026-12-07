"use client";

import { useEffect, useId, useRef, useState } from "react";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { DRAFT_RESTORE_EVENT, type DraftFields } from "@/lib/article-drafts";
import { MAX_INTERVIEW_QUESTIONS, parseInterviewField, splitArticleInterview, type ArticleInterview, type InterviewQuestion } from "@/lib/article-interview";

type EditorQuestion = InterviewQuestion & { id: string };
const fieldClass = "mt-2 w-full rounded-[12px] border border-black/10 bg-[#faf8f6] px-4 py-3 text-[15px] text-[#181818] outline-none focus:border-[#CE2127]";
const buttonClass = "inline-flex min-h-10 min-w-10 items-center justify-center rounded-lg border border-black/10 bg-white text-black/60 hover:border-[#CE2127] hover:text-[#CE2127] disabled:opacity-30 disabled:hover:border-black/10 disabled:hover:text-black/60";

export default function ArticleInterviewEditor({ initialValue }: { initialValue: ArticleInterview }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const sequence = useRef(initialValue.items.length);
  const prefix = useId();
  const [enabled, setEnabled] = useState(initialValue.enabled);
  const [items, setItems] = useState<EditorQuestion[]>(() => initialValue.items.map((item, i) => ({ ...item, id: String(i) })));
  const [removed, setRemoved] = useState<{ item: EditorQuestion; index: number } | null>(null);
  const [announcement, setAnnouncement] = useState("");

  useEffect(() => {
    const form = rootRef.current?.closest("form");
    if (!form) return;
    const restore = (event: Event) => {
      const fields = (event as CustomEvent<DraftFields>).detail;
      let interview: ArticleInterview;
      try {
        interview = fields.interview?.[0] ? parseInterviewField(fields.interview[0]) : splitArticleInterview(fields.body?.[0] ?? "").interview;
      } catch {
        setAnnouncement("The interview recovery copy could not be read. Please check the saved article.");
        return;
      }
      setEnabled(interview.enabled);
      setItems(interview.items.map((item) => ({ ...item, id: String(sequence.current++) })));
      setRemoved(null);
    };
    form.addEventListener(DRAFT_RESTORE_EVENT, restore);
    return () => form.removeEventListener(DRAFT_RESTORE_EVENT, restore);
  }, []);

  function addQuestion() {
    if (items.length >= MAX_INTERVIEW_QUESTIONS) return;
    const id = String(sequence.current++);
    setItems((current) => [...current, { id, question: "", answer: "" }]);
    setAnnouncement("Question added.");
    requestAnimationFrame(() => document.getElementById(`${prefix}-${id}-question`)?.focus());
  }

  function update(id: string, field: "question" | "answer", value: string) {
    setItems((current) => current.map((item) => item.id === id ? { ...item, [field]: value } : item));
  }

  function move(index: number, direction: -1 | 1) {
    setItems((current) => {
      const next = [...current];
      [next[index], next[index + direction]] = [next[index + direction], next[index]];
      return next;
    });
    setAnnouncement(`Question moved to position ${index + direction + 1}.`);
  }

  return (
    <div ref={rootRef} className="mt-8 border-t border-black/10 pt-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-[20px] font-body font-bold tracking-[-0.03em] text-[#181818]">Interview</h2>
          <p className="mt-2 max-w-xl text-[13px] leading-[1.7] text-black/55">Your introduction and article text appear first, followed by the questions and answers.</p>
        </div>
        <label className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-[#181818]">
          <input type="checkbox" checked={enabled} onChange={(event) => {
            setEnabled(event.target.checked);
            if (event.target.checked && !items.length) addQuestion();
          }} className="h-4 w-4 accent-[#CE2127]" />
          Add interview section
        </label>
      </div>
      <input type="hidden" name="interview" value={JSON.stringify({ enabled, items: items.map(({ question, answer }) => ({ question, answer })) })} />
      {enabled ? (
        <div className="mt-5 space-y-4">
          {items.map((item, index) => (
            <section key={item.id} aria-labelledby={`${prefix}-${item.id}-heading`} className="rounded-[16px] border border-black/10 bg-white p-4 sm:p-5">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <h3 id={`${prefix}-${item.id}-heading`} className="text-sm font-semibold text-[#181818]">Question {index + 1}</h3>
                <div className="flex gap-2">
                  <button type="button" className={buttonClass} disabled={index === 0} aria-label={`Move question ${index + 1} up`} onClick={() => move(index, -1)}><ArrowUp size={16} aria-hidden="true" /></button>
                  <button type="button" className={buttonClass} disabled={index === items.length - 1} aria-label={`Move question ${index + 1} down`} onClick={() => move(index, 1)}><ArrowDown size={16} aria-hidden="true" /></button>
                  <button type="button" className={buttonClass} aria-label={`Remove question ${index + 1}`} onClick={() => {
                    setRemoved({ item, index });
                    setItems((current) => current.filter((entry) => entry.id !== item.id));
                    setAnnouncement(`Question ${index + 1} removed. Undo is available below.`);
                  }}><Trash2 size={16} aria-hidden="true" /></button>
                </div>
              </div>
              <label htmlFor={`${prefix}-${item.id}-question`} className="block text-[13px] font-medium text-black/60">Question</label>
              <textarea id={`${prefix}-${item.id}-question`} rows={2} maxLength={2000} required={!!item.answer.trim()} value={item.question} onChange={(event) => update(item.id, "question", event.target.value)} placeholder="What would you like to ask?" className={`${fieldClass} font-semibold`} />
              <label htmlFor={`${prefix}-${item.id}-answer`} className="mt-4 block text-[13px] font-medium text-black/60">Answer</label>
              <textarea id={`${prefix}-${item.id}-answer`} rows={5} maxLength={50000} required={!!item.question.trim()} value={item.answer} onChange={(event) => update(item.id, "answer", event.target.value)} placeholder="Write or paste the answer. Leave a blank line between paragraphs." className={`${fieldClass} leading-[1.85]`} />
            </section>
          ))}
          <button type="button" disabled={items.length >= MAX_INTERVIEW_QUESTIONS} onClick={addQuestion} className="flex min-h-11 w-full items-center justify-center gap-2 rounded-[12px] border border-dashed border-black/20 px-4 py-3 text-sm font-semibold text-[#CE2127] hover:border-[#CE2127] disabled:opacity-40"><Plus size={16} aria-hidden="true" /> Add a question</button>
        </div>
      ) : items.length ? <p className="mt-4 text-sm text-black/60">The interview will be removed from the article when you save. Turn it back on to keep these questions.</p> : null}
      {removed ? <p className="mt-3 text-sm text-black/60">Question removed. <button type="button" disabled={items.length >= MAX_INTERVIEW_QUESTIONS} className="min-h-10 px-2 font-semibold text-[#CE2127] underline disabled:opacity-40" onClick={() => {
        setItems((current) => [...current.slice(0, removed.index), removed.item, ...current.slice(removed.index)]);
        setRemoved(null);
        setAnnouncement("Question restored.");
      }}>Undo</button></p> : null}
      <p role="status" className="sr-only">{announcement}</p>
    </div>
  );
}
