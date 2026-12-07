/** A format label inside a positioned article-cover container. */
export default function ArticleInterviewBadge({ hasInterview }: { hasInterview?: boolean }) {
  if (!hasInterview) return null;

  return (
    <span className="pointer-events-none absolute bottom-[10px] left-[10px] z-10 rounded-[3px] bg-[#CE2127] px-[7px] py-[5px] font-body text-[11px] font-semibold leading-none tracking-[0.015em] text-white">
      Interview
    </span>
  );
}
