import Link from "next/link";
import { AppShell } from "@/components/AppShell";
import { MarkdownArticle } from "@/components/MarkdownArticle";
import { readFileSync } from "fs";
import path from "path";

const FILES: Record<string, { file: string; title: string; subtitle: string }> = {
  locataire: {
    file: "guide-locataire.md",
    title: "Guide locataire",
    subtitle: "Trouver un logement en sécurité",
  },
  proprietaire: {
    file: "guide-proprietaire.md",
    title: "Guide propriétaire",
    subtitle: "Publier et gérer vos biens",
  },
  agence: {
    file: "guide-agence.md",
    title: "Guide agence",
    subtitle: "Agence Pro KongoImmo",
  },
  faq: {
    file: "faq.md",
    title: "FAQ",
    subtitle: "Questions fréquentes",
  },
};

type Props = { params: { slug: string } };

export function generateStaticParams() {
  return Object.keys(FILES).map((slug) => ({ slug }));
}

function loadMarkdown(filename: string): string {
  const docsPath = path.join(process.cwd(), "..", "docs", "utilisateur", filename);
  return readFileSync(docsPath, "utf8");
}

export default function AideGuidePage({ params }: Props) {
  const meta = FILES[params.slug];
  if (!meta) {
    return (
      <AppShell title="Page introuvable">
        <Link href="/aide" className="text-sm text-gold">
          ← Retour à l&apos;aide
        </Link>
      </AppShell>
    );
  }

  const content = loadMarkdown(meta.file);

  return (
    <AppShell subtitle={meta.subtitle} title={meta.title}>
      <Link href="/aide" className="mb-3 inline-block text-[10px] font-semibold text-gold">
        ← Tous les guides
      </Link>
      <MarkdownArticle content={content} />
    </AppShell>
  );
}
