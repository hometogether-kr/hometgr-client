import Image from "next/image";

import { getTermsPageSources } from "@/features/agree-terms";

interface ScannedDocumentProps {
  document: "service" | "privacy" | "location" | "marketing";
  title: string;
}

export function ScannedDocument({ document, title }: ScannedDocumentProps) {
  const pages = getTermsPageSources(document);
  return (
    <div className="space-y-3">
      {pages.map((source, index) => (
        <Image
          key={source}
          src={source}
          alt={`${title} ${index + 1}쪽`}
          width={2483}
          height={3513}
          unoptimized
          loading={index === 0 ? "eager" : "lazy"}
          className="h-auto w-full border border-grayscale-200"
        />
      ))}
    </div>
  );
}
