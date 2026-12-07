import ArticleDraftForm from "@/components/backoffice/ArticleDraftForm";
import { requireBackofficeAccess } from "@/lib/supabase/backoffice";
import ArticleSeoAssistant from "@/components/backoffice/ArticleSeoAssistant";
import { getArticleSeoSettings } from "@/lib/article-seo-settings";
import { getPublicArticles } from "@/lib/public-articles";
import ArticleImageFraming from "@/components/backoffice/ArticleImageFraming";
import type { ArticleRecord } from "@/lib/articles";
import {
  BACKOFFICE_ARTICLE_CATEGORIES,
  BACKOFFICE_ARTICLE_STATUSES,
  displayDateToInputValue,
  getBackofficeCategoryLabel,
  type BackofficeArticle,
} from "@/lib/backoffice-articles";
import ArticleBodyEditor from "@/components/backoffice/ArticleBodyEditor";
import ArticleInterviewEditor from "@/components/backoffice/ArticleInterviewEditor";
import { splitArticleInterview } from "@/lib/article-interview";
import ArticlePreviewButton from "@/components/backoffice/ArticlePreviewButton";
import FormSubmitButton from "@/components/backoffice/FormSubmitButton";

type ArticleEditorFormProps = {
  action: (formData: FormData) => void | Promise<void>;
  article?: BackofficeArticle | null;
  submitLabel: string;
  mode: "new" | "edit";
  mediaFraming?: Pick<ArticleRecord, "heroImagePositionX" | "heroImagePositionY" | "bottomImagePositionX" | "bottomImagePositionY">;
  imagePositionX?: number;
  imagePositionY?: number;
  homepageImagePositionX?: number;
  homepageImagePositionY?: number;
};

export default async function ArticleEditorForm({
  action,
  article,
  submitLabel,
  mode,
  mediaFraming,
  imagePositionX,
  imagePositionY,
  homepageImagePositionX,
  homepageImagePositionY,
}: ArticleEditorFormProps) {
  const { user } = await requireBackofficeAccess();
  const [seo, published] = await Promise.all([getArticleSeoSettings(article?.slug ?? ""), getPublicArticles()]);
  const relatedArticles = published.filter((entry) => entry.slug !== article?.slug).map(({ title, slug, category, tags }) => ({ title, slug, category, tags }));
  const secondaryCategories = article?.secondary_categories ?? [];
  const articleContent = splitArticleInterview(article?.body ?? "");
  const resolvedImagePositionX = typeof imagePositionX === "number" ? imagePositionX : 50;
  const resolvedImagePositionY = typeof imagePositionY === "number" ? imagePositionY : 50;
  const resolvedHomepageImagePositionX =
    typeof homepageImagePositionX === "number"
      ? homepageImagePositionX
      : resolvedImagePositionX;
  const resolvedHomepageImagePositionY =
    typeof homepageImagePositionY === "number"
      ? homepageImagePositionY
      : resolvedImagePositionY;

  return (
    <ArticleDraftForm key={`${user.id}:${article?.id ?? "new"}:${article?.updated_at ?? ""}`} action={action} scope={`${user.id}:${article?.id ?? "new"}`} baseVersion={article?.updated_at ?? "new"}>
      {mode === "edit" && article ? (
        <input type="hidden" name="id" value={article.id} />
      ) : null}

      <div className="rounded-[20px] border border-black/8 bg-white p-6 shadow-[0_12px_30px_rgba(0,0,0,0.05)]">
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <label className="block">
            <span className="text-[13px] font-body font-medium text-black/60">
              Title
            </span>
            <input
              name="title"
              defaultValue={article?.title ?? ""}
              className="mt-2 h-[48px] w-full rounded-[12px] border border-black/10 bg-[#faf8f6] px-4 outline-none focus:border-[#CE2127]"
              placeholder="Write the article title"
              required
            />
          </label>
          <label className="block">
            <span className="text-[13px] font-body font-medium text-black/60">
              Slug
            </span>
            <input
              name="slug"
              defaultValue={article?.slug ?? ""}
              className="mt-2 h-[48px] w-full rounded-[12px] border border-black/10 bg-[#faf8f6] px-4 outline-none focus:border-[#CE2127]"
              placeholder="Leave blank to generate from title"
            />
          </label>
          <label className="block">
            <span className="text-[13px] font-body font-medium text-black/60">
              Main section
            </span>
            <select
              name="primary_category"
              defaultValue={article?.primary_category ?? "Music"}
              className="mt-2 h-[48px] w-full rounded-[12px] border border-black/10 bg-[#faf8f6] px-4 outline-none focus:border-[#CE2127]"
            >
              {BACKOFFICE_ARTICLE_CATEGORIES.map((category) => (
                <option key={category} value={category}>
                  {getBackofficeCategoryLabel(category)}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="text-[13px] font-body font-medium text-black/60">
              Publish date
            </span>
            <input
              name="date_label"
              type="date"
              defaultValue={displayDateToInputValue(article?.date_label)}
              className="mt-2 h-[48px] w-full rounded-[12px] border border-black/10 bg-[#faf8f6] px-4 outline-none focus:border-[#CE2127]"
            />
          </label>
        </div>

        <div className="mt-6">
          <span className="text-[13px] font-body font-medium text-black/60">
            Extra sections
          </span>
          <div className="mt-3 flex flex-wrap gap-3">
            {BACKOFFICE_ARTICLE_CATEGORIES.map((category) => (
              <label
                key={category}
                className="inline-flex items-center gap-2 rounded-full border border-black/10 bg-[#faf8f6] px-4 py-2 text-[14px] font-body text-[#181818]"
              >
                <input
                  type="checkbox"
                  name="secondary_categories"
                  value={category}
                  defaultChecked={secondaryCategories.includes(category)}
                  className="h-4 w-4 accent-[#CE2127]"
                />
                {getBackofficeCategoryLabel(category)}
              </label>
            ))}
          </div>
        </div>

        <div className="mt-6">
          <span className="text-[13px] font-body font-medium text-black/60">
            Tags
          </span>
          <input
            name="tags"
            defaultValue={(article?.tags ?? []).join(", ")}
            className="mt-2 h-[48px] w-full rounded-[12px] border border-black/10 bg-[#faf8f6] px-4 outline-none focus:border-[#CE2127]"
            placeholder="Kanye West, Los Angeles, SoFi Stadium"
          />
          <p className="mt-2 text-[12px] font-body leading-[1.6] text-black/45">
            Separate tags with commas. They help organise stories and site search. Use relevant topics; tags do not guarantee Google rankings.
          </p>
        </div>

        <div className="mt-6">
          <span className="text-[13px] font-body font-medium text-black/60">
            Summary
          </span>
          <textarea
            name="summary"
            defaultValue={article?.summary ?? ""}
            className="mt-2 h-[110px] w-full rounded-[12px] border border-black/10 bg-[#faf8f6] px-4 py-3 outline-none focus:border-[#CE2127]"
            placeholder="Short recap used across listings and homepage blocks"
            required
          />
        </div>

        <div className="mt-6">
          <span className="text-[13px] font-body font-medium text-black/60">
            Intro
          </span>
          <textarea
            name="intro"
            defaultValue={article?.intro ?? ""}
            className="mt-2 h-[130px] w-full rounded-[12px] border border-black/10 bg-[#faf8f6] px-4 py-3 outline-none focus:border-[#CE2127]"
            placeholder="Opening paragraph shown at the top of the article"
            required
          />
        </div>

        <div className="mt-6">
          <span className="text-[13px] font-body font-medium text-black/60">
            Article text
          </span>
          <ArticleBodyEditor initialValue={articleContent.body} />
        </div>
        <ArticleInterviewEditor initialValue={articleContent.interview} />
      </div>

      <div className="space-y-6">
        <div className="rounded-[20px] border border-black/8 bg-white p-6 shadow-[0_12px_30px_rgba(0,0,0,0.05)]">
          <h2 className="text-[20px] font-body font-bold tracking-[-0.03em] text-[#181818]">
            Publishing
          </h2>
          <label className="mt-4 block">
            <span className="text-[13px] font-body font-medium text-black/60">
              Status
            </span>
            <select
              name="status"
              defaultValue={article?.status ?? "draft"}
              className="mt-2 h-[48px] w-full rounded-[12px] border border-black/10 bg-[#faf8f6] px-4 outline-none focus:border-[#CE2127]"
            >
              {BACKOFFICE_ARTICLE_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {status.charAt(0).toUpperCase() + status.slice(1)}
                </option>
              ))}
            </select>
          </label>
        </div>

        <ArticleSeoAssistant initial={seo} relatedArticles={relatedArticles} />

        <div className="rounded-[20px] border border-black/8 bg-white p-6 shadow-[0_12px_30px_rgba(0,0,0,0.05)]">
          <h2 className="text-[20px] font-body font-bold tracking-[-0.03em] text-[#181818]">
            Media
          </h2>
          <div className="mt-4 space-y-4">
            <label className="block">
              <span className="text-[13px] font-body font-medium text-black/60">
                Cover image link
              </span>
              <input
                name="image"
                defaultValue={article?.image ?? ""}
                className="mt-2 h-[48px] w-full rounded-[12px] border border-black/10 bg-[#faf8f6] px-4 outline-none focus:border-[#CE2127]"
                placeholder="https://..."
              />
            </label>
            <label className="block">
              <span className="text-[13px] font-body font-medium text-black/60">
                Or upload cover image
              </span>
              <input
                name="image_file"
                type="file"
                accept="image/*"
                className="mt-2 block w-full rounded-[12px] border border-black/10 bg-[#faf8f6] px-4 py-3 text-[14px] font-body text-[#181818] file:mr-4 file:rounded-[10px] file:border-0 file:bg-[#CE2127] file:px-4 file:py-2 file:text-white"
              />
            </label>
            <label className="block">
              <span className="text-[13px] font-body font-medium text-black/60">
                Image caption
              </span>
              <input
                name="image_caption"
                defaultValue={article?.image_caption ?? ""}
                className="mt-2 h-[48px] w-full rounded-[12px] border border-black/10 bg-[#faf8f6] px-4 outline-none focus:border-[#CE2127]"
                placeholder="Optional caption"
              />
            </label>
            <label className="block">
              <span className="text-[13px] font-body font-medium text-black/60">
                Hero media type
              </span>
              <select
                name="hero_media_type"
                defaultValue={article?.hero_media_type ?? "image"}
                className="mt-2 h-[48px] w-full rounded-[12px] border border-black/10 bg-[#faf8f6] px-4 outline-none focus:border-[#CE2127]"
              >
                <option value="image">Image</option>
                <option value="video">Video</option>
              </select>
            </label>
            <label className="block">
              <span className="text-[13px] font-body font-medium text-black/60">
                Hero media link
              </span>
              <input
                name="hero_media_src"
                defaultValue={article?.hero_media_src ?? ""}
                className="mt-2 h-[48px] w-full rounded-[12px] border border-black/10 bg-[#faf8f6] px-4 outline-none focus:border-[#CE2127]"
                placeholder="https://..."
              />
            </label>
            <label className="block">
              <span className="text-[13px] font-body font-medium text-black/60">
                Or upload hero image
              </span>
              <input
                name="hero_media_file"
                type="file"
                accept="image/*"
                className="mt-2 block w-full rounded-[12px] border border-black/10 bg-[#faf8f6] px-4 py-3 text-[14px] font-body text-[#181818] file:mr-4 file:rounded-[10px] file:border-0 file:bg-[#CE2127] file:px-4 file:py-2 file:text-white"
              />
            </label>
            <label className="block">
              <span className="text-[13px] font-body font-medium text-black/60">
                Bottom media type
              </span>
              <select
                name="bottom_media_type"
                defaultValue={article?.bottom_media_type ?? "none"}
                className="mt-2 h-[48px] w-full rounded-[12px] border border-black/10 bg-[#faf8f6] px-4 outline-none focus:border-[#CE2127]"
              >
                <option value="none">None</option>
                <option value="image">Image</option>
                <option value="youtube">YouTube</option>
              </select>
            </label>
            <label className="block">
              <span className="text-[13px] font-body font-medium text-black/60">
                Bottom media link
              </span>
              <input
                name="bottom_media_src"
                defaultValue={article?.bottom_media_src ?? ""}
                className="mt-2 h-[48px] w-full rounded-[12px] border border-black/10 bg-[#faf8f6] px-4 outline-none focus:border-[#CE2127]"
                placeholder="https://..."
              />
            </label>
            <label className="block">
              <span className="text-[13px] font-body font-medium text-black/60">
                Or upload bottom image
              </span>
              <input
                name="bottom_media_file"
                type="file"
                accept="image/*"
                className="mt-2 block w-full rounded-[12px] border border-black/10 bg-[#faf8f6] px-4 py-3 text-[14px] font-body text-[#181818] file:mr-4 file:rounded-[10px] file:border-0 file:bg-[#CE2127] file:px-4 file:py-2 file:text-white"
              />
            </label>
            <ArticleImageFraming
              initial={{
                cover: [resolvedImagePositionX, resolvedImagePositionY],
                homepage: [resolvedHomepageImagePositionX, resolvedHomepageImagePositionY],
                hero: [mediaFraming?.heroImagePositionX ?? resolvedImagePositionX, mediaFraming?.heroImagePositionY ?? (article?.slug === "oddity-beyond-the-decks" ? 0 : resolvedImagePositionY)],
                bottom: [mediaFraming?.bottomImagePositionX ?? 50, mediaFraming?.bottomImagePositionY ?? 50],
              }}
            />
          </div>
        </div>

        <div className="rounded-[20px] border border-black/8 bg-white p-6 shadow-[0_12px_30px_rgba(0,0,0,0.05)]">
          <h2 className="text-[20px] font-body font-bold tracking-[-0.03em] text-[#181818]">
            Save
          </h2>
          <p className="mt-3 text-[14px] font-body leading-[1.75] text-black/60">
            Preview your latest edits before saving or publishing your article.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <ArticlePreviewButton />
            <FormSubmitButton label={submitLabel} pendingLabel="Saving changes..." />
          </div>
        </div>
      </div>
    </ArticleDraftForm>
  );
}
