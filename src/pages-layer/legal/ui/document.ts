import type { ReactNode } from "react";

export interface LegalDocument {
  title: string;
  intro: ReactNode;
  sections: { id: string; title: string; body: ReactNode }[];
}
