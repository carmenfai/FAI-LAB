import { ReportView } from "@/components/ReportView";
export const metadata = { title: "Laboratory report | FAI LAB", robots: { index: false } };
export default async function Page({ params }: { params: Promise<{ id: string }> }) { const { id } = await params; return <ReportView key={id} id={id} />; }
