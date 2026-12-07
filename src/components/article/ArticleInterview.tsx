import type { ArticleInterview as Interview } from "@/lib/article-interview";

export default function ArticleInterview({ interview }: { interview: Interview }) {
  if (!interview.enabled || !interview.items.length) return null;

  return (
    <section aria-label="The interview" className="mt-10 border-t border-black/10 pt-7 sm:mt-12">
      <h2 className="text-[23px] font-body font-bold tracking-[-0.03em] text-[#171717]">The interview</h2>
      <div className="mt-7 space-y-8">
        {interview.items.map((item, index) => (
          <section key={index} className="min-w-0">
            <h3 className="whitespace-pre-wrap break-words text-[18px] font-body font-bold leading-[1.5] tracking-[-0.02em] text-[#171717] sm:text-[19px]">{item.question}</h3>
            <div className="mt-3 space-y-5 text-[16px] font-normal leading-[1.85] text-black/75" style={{ fontFamily: "Georgia, serif" }}>
              {item.answer.split(/\n{2,}/).filter(Boolean).map((paragraph, paragraphIndex) => (
                <p key={paragraphIndex} className="whitespace-pre-wrap break-words">{paragraph}</p>
              ))}
            </div>
          </section>
        ))}
      </div>
    </section>
  );
}
