import { Division } from "@/components/Research";
import { departments } from "@/content/departments";
type P = { params: Promise<{ division: string }> };
export const generateStaticParams = () => departments.map((d) => ({ division: d.id }));
export async function generateMetadata({ params }: P) { const { division } = await params, d = departments.find((x) => x.id === division); return { title: `${d?.name ?? "Research"} | FAI LAB`, description: d?.scope }; }
export default async function Page({ params }: P) { const { division } = await params; return <Division key={division} id={division} />; }
