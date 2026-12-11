import { serializeStructuredData } from "@/lib/seo-data";
import { headers } from "next/headers";

type JsonLdProps = {
  data: Record<string, unknown> | Array<Record<string, unknown>>;
};

export default async function JsonLd({ data }: JsonLdProps) {
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  return (
    <script
      type="application/ld+json"
      nonce={nonce}
      dangerouslySetInnerHTML={{
        __html: serializeStructuredData(data),
      }}
    />
  );
}
