import { getLegalTitle, LegalPage } from "@/pages-layer/legal";

type Props = PageProps<"/privacy-policy">;

export async function generateMetadata({ searchParams }: Props) {
  return { title: getLegalTitle("privacy", await searchParams) };
}

export default async function Page({ searchParams }: Props) {
  return <LegalPage area="privacy" query={await searchParams} />;
}
