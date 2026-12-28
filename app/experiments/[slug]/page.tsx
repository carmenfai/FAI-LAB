import { ExperimentView } from "@/components/ExperimentView";
import { code, experiments } from "@/content/experiments";
type P = { params: Promise<{ slug: string }> };
export const generateStaticParams = () => experiments.map(({ slug }) => ({ slug }));
export async function generateMetadata({ params }: P) {
  const { slug } = await params, x = experiments.find((e) => e.slug === slug);
  return x ? { title: `${code(x.no)} ${x.title} | FAI LAB`, description: x.objective, openGraph: { images: [`/plates/${x.plate}.jpg`] } } : { title: "Experiment | FAI LAB" };
}
export default async function Page({ params }: P) { return <ExperimentView slug={(await params).slug} />; }
