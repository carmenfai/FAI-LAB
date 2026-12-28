/** Hand a generated file to the person: a normal download, or Claude's save dialog inside the hosted preview. */
type Host = { claude?: { use?: (n: string) => Promise<{ save: (r: { filename: string; data: Blob }) => Promise<unknown> } | null> } };
export async function saveFile(filename: string, data: Blob): Promise<"saved" | "declined"> {
  const host = (window as unknown as Host).claude;
  if (host?.use) {
    const d = await host.use("downloads");
    if (!d) throw new Error("unavailable");
    try { await d.save({ filename, data }); return "saved"; }
    catch (e) { if ((e as { code?: string }).code === "declined") return "declined"; throw e; }
  }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(data);
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
  return "saved";
}
