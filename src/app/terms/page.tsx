import { getLegalTitle, LegalPage } from "@/pages-layer/legal";

type Props = PageProps<"/terms">;

export async function generateMetadata({ searchParams }: Props) {
  return { title: getLegalTitle("service", await searchParams) };
}

export default async function Page({ searchParams }: Props) {
  return <LegalPage area="service" query={await searchParams} />;
}
