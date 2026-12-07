import { DomUtils, parseDocument } from "htmlparser2";
import { isRichTextHtml, paragraphsToHtml, sanitizeArticleBodyHtml } from "./article-rich-text";

export type InterviewQuestion = { question: string; answer: string };
export type ArticleInterview = { enabled: boolean; items: InterviewQuestion[] };
export const MAX_INTERVIEW_QUESTIONS = 100;
export const EMPTY_INTERVIEW: ArticleInterview = { enabled: false, items: [] };

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[character]!);
}

/** Read the structured tail of an article without changing its original prose. */
export function splitArticleInterview(value: string): { body: string; interview: ArticleInterview } {
  if (!value.includes("article-interview")) return { body: value, interview: { ...EMPTY_INTERVIEW, items: [] } };
  const document = parseDocument(value, { withStartIndices: true, withEndIndices: true });
  const sections = document.children.filter((node) =>
    node.type === "tag" && node.name === "div" &&
    node.attribs.class?.split(/\s+/).includes("article-interview")
  );
  const items: InterviewQuestion[] = [];
  const ranges: Array<[number, number]> = [];
  for (const section of sections) {
    if (section.type !== "tag" || section.startIndex == null || section.endIndex == null) continue;
    ranges.push([section.startIndex, section.endIndex + 1]);
    for (const item of section.children) {
      if (item.type !== "tag" || !item.attribs.class?.split(/\s+/).includes("article-interview-item")) continue;
      const question = item.children.find((child) => child.type === "tag" && child.name === "h3");
      const answers = item.children.filter((child) => child.type === "tag" && child.name === "p");
      const q = question ? DomUtils.textContent(question).trim() : "";
      const a = answers.map((answer) => DomUtils.textContent(answer)).join("\n\n").trim();
      if (q && a) items.push({ question: q, answer: a });
    }
  }
  let body = value;
  for (const [start, end] of ranges.reverse()) body = body.slice(0, start) + body.slice(end);
  return { body: body.trim(), interview: { enabled: items.length > 0, items } };
}

/** The form and recovery copy use one JSON field, preserving question order. */
export function parseInterviewField(value: unknown): ArticleInterview {
  if (value == null || value === "") return { ...EMPTY_INTERVIEW, items: [] };
  if (typeof value !== "string" || value.length > 1_000_000) throw new Error("The interview is too large to save.");
  let data;
  try { data = JSON.parse(value); } catch { throw new Error("The interview could not be read. Please reload the editor and try again."); }
  if (!data || typeof data.enabled !== "boolean" || !Array.isArray(data.items) || data.items.length > MAX_INTERVIEW_QUESTIONS) {
    throw new Error(`An interview can contain up to ${MAX_INTERVIEW_QUESTIONS} questions.`);
  }
  const items: InterviewQuestion[] = data.items.map((item: unknown) => {
    if (!item || typeof item !== "object" || !("question" in item) || !("answer" in item) ||
      typeof item.question !== "string" || typeof item.answer !== "string" ||
      item.question.length > 2_000 || item.answer.length > 50_000) {
      throw new Error("Each interview question must contain text, with an answer of no more than 50,000 characters.");
    }
    return { question: item.question.trim(), answer: item.answer.replace(/\r\n?/g, "\n").trim() };
  });
  return { enabled: data.enabled, items };
}

export function validateInterview(interview: ArticleInterview) {
  if (!interview.enabled) return;
  const filled = interview.items.filter((item) => item.question || item.answer);
  if (!filled.length) throw new Error("Add at least one question and answer, or turn off the interview section.");
  if (filled.some((item) => !item.question || !item.answer)) throw new Error("Please complete both the question and answer for each interview entry.");
}

/** Store prose and Q&A atomically in the existing, sanitized article body. */
export function composeArticleInterview(body: string, interview: ArticleInterview) {
  const prose = splitArticleInterview(body).body;
  const html = isRichTextHtml(prose) ? prose : paragraphsToHtml(prose);
  const items = interview.enabled ? interview.items.filter((item) => item.question.trim() && item.answer.trim()) : [];
  const tail = items.length ? `<div class="article-interview"><h3>The interview</h3>${items.map((item) =>
    `<div class="article-interview-item"><h3>${escapeHtml(item.question)}</h3>${item.answer.split(/\n{2,}/).map((paragraph) => `<p>${escapeHtml(paragraph)}</p>`).join("")}</div>`
  ).join("")}</div>` : "";
  return sanitizeArticleBodyHtml(html + tail);
}
