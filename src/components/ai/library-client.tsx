"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  FileText,
  FolderOpen,
  MessageCircleQuestion,
  Sparkles,
  Trash2,
  Upload,
} from "lucide-react";
import { apiFetch, ApiClientError } from "@/lib/api-client";
import {
  MATERIAL_FORMAT_OPTIONS,
  MATERIAL_TYPE_LABELS,
} from "@/lib/constants";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { EmptyState } from "@/components/ui/empty-state";
import { MarkdownContent } from "@/components/learning/markdown-content";

interface MaterialItem {
  id: string;
  type: string;
  mode: "EXAM" | "EXPLORATION";
  title: string;
  status: string;
  provider: string | null;
  createdAt: string;
  courseTitle: string | null;
}

interface DocumentItem {
  id: string;
  title: string;
  sourceType: string;
  charCount: number;
  createdAt: string;
}

interface DoubtItem {
  id: string;
  title: string;
  anchorText: string | null;
  lastAnswer: string;
  sourceLabel: string;
  updatedAt: string;
}

export function LibraryClient({
  initialMaterials,
  initialDocuments,
  doubts,
}: {
  initialMaterials: MaterialItem[];
  initialDocuments: DocumentItem[];
  doubts: DoubtItem[];
}) {
  const router = useRouter();
  const [materials, setMaterials] = useState(initialMaterials);
  const [typeFilter, setTypeFilter] = useState<string>("ALL");

  const [documents, setDocuments] = useState(initialDocuments);
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploadTitle, setUploadTitle] = useState("");
  const [uploading, setUploading] = useState(false);

  const [pasteTitle, setPasteTitle] = useState("");
  const [pasteText, setPasteText] = useState("");
  const [savingPaste, setSavingPaste] = useState(false);

  const filteredMaterials =
    typeFilter === "ALL"
      ? materials
      : materials.filter((m) => m.type === typeFilter);

  async function handleDeleteMaterial(id: string) {
    try {
      await apiFetch(`/api/materials/${id}`, { method: "DELETE" });
      setMaterials((prev) => prev.filter((m) => m.id !== id));
      toast.success("Material removed.");
    } catch {
      toast.error("Could not delete material.");
    }
  }

  async function handleFileUpload(e: React.FormEvent) {
    e.preventDefault();
    if (!uploadFile) {
      toast.error("Choose a .pdf, .txt, or .md file up to 5 MB.");
      return;
    }
    setUploading(true);
    try {
      const form = new FormData();
      form.append("file", uploadFile);
      if (uploadTitle.trim()) form.append("title", uploadTitle.trim());

      const res = await apiFetch<{
        document: {
          id: string;
          title: string;
          sourceType: string;
          charCount: number;
          createdAt: string;
        };
      }>("/api/documents", {
        method: "POST",
        body: form,
      });

      setDocuments((prev) => [res.document, ...prev]);
      setUploadFile(null);
      setUploadTitle("");
      toast.success("Document imported! Open it to highlight lines and ask doubts.");
      router.push(`/library/documents/${res.document.id}`);
    } catch (err) {
      toast.error(
        err instanceof ApiClientError
          ? err.message
          : "Could not upload document."
      );
    } finally {
      setUploading(false);
    }
  }

  async function handlePasteSave(e: React.FormEvent) {
    e.preventDefault();
    setSavingPaste(true);
    try {
      const res = await apiFetch<{
        document: {
          id: string;
          title: string;
          sourceType: string;
          charCount: number;
          createdAt: string;
        };
      }>("/api/documents", {
        method: "POST",
        json: { title: pasteTitle.trim(), text: pasteText },
      });
      setDocuments((prev) => [res.document, ...prev]);
      setPasteTitle("");
      setPasteText("");
      toast.success("Notes saved to your library.");
      router.push(`/library/documents/${res.document.id}`);
    } catch (err) {
      toast.error(
        err instanceof ApiClientError ? err.message : "Could not save document."
      );
    } finally {
      setSavingPaste(false);
    }
  }

  async function handleDeleteDocument(id: string) {
    try {
      await apiFetch(`/api/documents/${id}`, { method: "DELETE" });
      setDocuments((prev) => prev.filter((d) => d.id !== id));
      toast.success("Document deleted.");
    } catch {
      toast.error("Could not delete document.");
    }
  }

  return (
    <Tabs defaultValue="materials">
      <TabsList>
        <TabsTrigger value="materials">
          Study Materials ({materials.length})
        </TabsTrigger>
        <TabsTrigger value="documents">
          My Documents ({documents.length})
        </TabsTrigger>
        <TabsTrigger value="doubts">
          Saved Doubts ({doubts.length})
        </TabsTrigger>
      </TabsList>

      {/* TAB 1: GENERATED MATERIALS */}
      <TabsContent value="materials" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Select value={typeFilter} onValueChange={setTypeFilter}>
            <SelectTrigger className="w-56 h-9 text-xs" aria-label="Filter by format">
              <SelectValue placeholder="All formats" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All formats</SelectItem>
              {MATERIAL_FORMAT_OPTIONS.map((f) => (
                <SelectItem key={f.value} value={f.value}>
                  {f.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Button size="sm" asChild>
            <Link href="/study">
              <Sparkles className="h-4 w-4" />
              Generate new material
            </Link>
          </Button>
        </div>

        {filteredMaterials.length === 0 ? (
          <EmptyState
            icon={<FolderOpen className="h-6 w-6" />}
            title="No saved study materials yet"
            description="Generate notes, slides, flashcards, or quizzes in Study Studio and they will automatically appear here."
            action={
              <Button asChild>
                <Link href="/study">Open Study Studio</Link>
              </Button>
            }
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filteredMaterials.map((mat) => (
              <Card key={mat.id} className="flex flex-col justify-between">
                <CardContent className="p-5 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <Badge variant="teal">
                      {MATERIAL_TYPE_LABELS[mat.type] ?? mat.type}
                    </Badge>
                    <Badge
                      variant={mat.mode === "EXAM" ? "default" : "saffron"}
                    >
                      {mat.mode === "EXAM" ? "Exam" : "Explore"}
                    </Badge>
                  </div>

                  <div>
                    <Link
                      href={`/library/${mat.id}`}
                      className="font-serif text-base font-semibold text-ink hover:text-teal transition-colors line-clamp-2"
                    >
                      {mat.title}
                    </Link>
                    {mat.courseTitle && (
                      <p className="text-xs text-muted mt-1 truncate">
                        {mat.courseTitle}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-border/70 text-xs text-muted">
                    <span>
                      {new Date(mat.createdAt).toLocaleDateString()}
                    </span>
                    <div className="flex items-center gap-2">
                      <Link
                        href={`/library/${mat.id}`}
                        className="font-semibold text-teal hover:underline"
                      >
                        Open
                      </Link>
                      <button
                        type="button"
                        aria-label={`Delete ${mat.title}`}
                        onClick={() => handleDeleteMaterial(mat.id)}
                        className="text-muted hover:text-danger cursor-pointer p-1"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </TabsContent>

      {/* TAB 2: DOCUMENTS (UPLOAD / PASTE) */}
      <TabsContent value="documents" className="space-y-6">
        <div className="grid gap-5 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Upload className="h-4 w-4 text-teal" />
                Upload a PDF, TXT, or Markdown file
              </CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleFileUpload} className="space-y-3">
                <div className="space-y-1.5">
                  <Label htmlFor="doc-file">File (max 5 MB)</Label>
                  <Input
                    id="doc-file"
                    type="file"
                    accept=".pdf,.txt,.md,application/pdf,text/plain,text/markdown"
                    onChange={(e) =>
                      setUploadFile(e.target.files?.[0] ?? null)
                    }
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="doc-title">Custom title (optional)</Label>
                  <Input
                    id="doc-title"
                    placeholder="e.g., Chapter 4 Handout"
                    value={uploadTitle}
                    onChange={(e) => setUploadTitle(e.target.value)}
                  />
                </div>
                <Button type="submit" size="sm" loading={uploading}>
                  Import document
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <FileText className="h-4 w-4 text-teal" />
                Paste study notes
              </CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handlePasteSave} className="space-y-3">
                <div className="space-y-1.5">
                  <Label htmlFor="paste-title">Title</Label>
                  <Input
                    id="paste-title"
                    required
                    placeholder="e.g., Lecture Notes on Operating Systems"
                    value={pasteTitle}
                    onChange={(e) => setPasteTitle(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="paste-body">Text</Label>
                  <Textarea
                    id="paste-body"
                    required
                    rows={4}
                    placeholder="Paste your lecture notes or reading excerpt here…"
                    value={pasteText}
                    onChange={(e) => setPasteText(e.target.value)}
                  />
                </div>
                <Button type="submit" size="sm" loading={savingPaste}>
                  Save notes
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>

        {documents.length === 0 ? (
          <EmptyState
            icon={<FileText className="h-6 w-6" />}
            title="No personal documents uploaded yet"
            description="Import a PDF or paste your class notes above—then select any line inside it to get instant AI explanations."
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {documents.map((doc) => (
              <Card key={doc.id}>
                <CardContent className="p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <Badge variant="default" className="uppercase">
                      {doc.sourceType}
                    </Badge>
                    <span className="text-xs text-muted">
                      {Math.max(1, Math.round(doc.charCount / 1000))}k chars
                    </span>
                  </div>
                  <Link
                    href={`/library/documents/${doc.id}`}
                    className="block font-serif text-base font-semibold text-ink hover:text-teal"
                  >
                    {doc.title}
                  </Link>
                  <div className="flex items-center justify-between pt-2 border-t border-border text-xs">
                    <Link
                      href={`/library/documents/${doc.id}`}
                      className="font-semibold text-teal hover:underline"
                    >
                      Read &amp; ask doubts
                    </Link>
                    <button
                      type="button"
                      aria-label={`Delete ${doc.title}`}
                      onClick={() => handleDeleteDocument(doc.id)}
                      className="text-muted hover:text-danger p-1 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </TabsContent>

      {/* TAB 3: DOUBTS HISTORY */}
      <TabsContent value="doubts" className="space-y-4">
        {doubts.length === 0 ? (
          <EmptyState
            icon={<MessageCircleQuestion className="h-6 w-6" />}
            title="No inline doubts asked yet"
            description="While reading any lesson, AI study note, or uploaded document, select a confusing sentence and click 'Explain this'."
          />
        ) : (
          <div className="space-y-3">
            {doubts.map((d) => (
              <Card key={d.id}>
                <CardContent className="p-5 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
                    <Badge variant="teal">{d.sourceLabel}</Badge>
                    <span>{new Date(d.updatedAt).toLocaleDateString()}</span>
                  </div>
                  {d.anchorText && (
                    <blockquote className="border-l-2 border-teal pl-3 text-xs italic text-ink-soft">
                      &ldquo;{d.anchorText}&rdquo;
                    </blockquote>
                  )}
                  <div className="text-xs">
                    <MarkdownContent
                      markdown={d.lastAnswer}
                      className="text-xs"
                    />
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </TabsContent>
    </Tabs>
  );
}
