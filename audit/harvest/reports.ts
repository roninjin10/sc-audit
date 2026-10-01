import { extractText, getDocumentProxy } from "unpdf";

const LISTING = "https://api.github.com/repos/ethereum-optimism/optimism/contents/docs/security-reviews";

export type Report = { name: string; url: string; text: string };

// The newest Optimism security reviews as text. Report files are named
// YYYY_MM-<scope>-<auditor>.pdf, so the name sorts by date. The audited commit
// usually appears only as a link, so each report's GitHub links are appended.
// Each report is capped so the agent's prompt stays a reasonable size.
export async function newestReports(limit: number, maxChars = 30_000): Promise<Report[]> {
  const res = await fetch(LISTING, { headers: { accept: "application/vnd.github+json" } });
  if (!res.ok) throw new Error(`GitHub listing: HTTP ${res.status}`);
  const files = (await res.json()) as { name: string; download_url: string }[];
  const pdfs = files.filter((f) => f.name.endsWith(".pdf")).sort((a, b) => b.name.localeCompare(a.name)).slice(0, limit);
  // The flow plans one agent step per requested report, so a short listing is an error.
  if (pdfs.length < limit) throw new Error(`Asked for ${limit} reports; GitHub lists ${pdfs.length}.`);
  return Promise.all(pdfs.map(async (f) => {
    const res = await fetch(f.download_url);
    if (!res.ok) throw new Error(`${f.name}: HTTP ${res.status}`);
    const pdf = await getDocumentProxy(new Uint8Array(await res.arrayBuffer()));
    const links = new Set<string>();
    for (let page = 1; page <= pdf.numPages; page++) {
      for (const a of await (await pdf.getPage(page)).getAnnotations()) {
        if (typeof a.url === "string" && a.url.startsWith("https://github.com/ethereum-optimism/")) links.add(a.url);
      }
    }
    const { text } = await extractText(pdf, { mergePages: true });
    return { name: f.name, url: f.download_url, text: `Links:\n${[...links].join("\n")}\n\n${text}`.slice(0, maxChars) };
  }));
}
