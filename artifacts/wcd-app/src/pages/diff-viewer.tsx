import {
  useGetWcdSnapshotDiff,
  getGetWcdSnapshotDiffQueryKey,
} from "@workspace/api-client-react";
import { useRoute, Link } from "wouter";
import { format } from "date-fns";
import { ArrowLeft, AlertTriangle, AlertCircle, Plus, Minus, Equal, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";

export default function DiffViewer() {
  const [, params] = useRoute("/diff/:snapshotId");
  const snapshotId = Number(params?.snapshotId);

  const { data: diff, isLoading, error } = useGetWcdSnapshotDiff(snapshotId, {
    query: { enabled: !!snapshotId, queryKey: getGetWcdSnapshotDiffQueryKey(snapshotId) },
  });

  if (isLoading) {
    return (
      <div className="space-y-6 animate-in fade-in duration-500">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-24 w-full rounded-xl" />
        <Skeleton className="h-[500px] w-full rounded-xl" />
      </div>
    );
  }

  if (error || !diff) {
    return (
      <div className="flex flex-col items-center justify-center h-64 space-y-4 text-center">
        <AlertCircle className="w-12 h-12 text-destructive" />
        <h2 className="text-xl font-bold">Diff not found</h2>
        <Link href="/sites"><Button variant="outline">Back to Sites</Button></Link>
      </div>
    );
  }

  const totalAdded = diff.addedLines;
  const totalRemoved = diff.removedLines;

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      {/* Header */}
      <div className="flex items-start gap-4">
        <Link href={`/sites/${diff.siteId}/history`}>
          <Button variant="ghost" size="icon" className="rounded-full mt-1">
            <ArrowLeft className="w-5 h-5" />
          </Button>
        </Link>
        <div className="flex-1 min-w-0">
          <h1 className="text-3xl font-bold tracking-tight">Change Diff</h1>
          <div className="flex items-center gap-2 mt-1.5">
            <a href={diff.siteUrl} target="_blank" rel="noopener noreferrer"
              className="text-primary hover:underline text-sm font-mono flex items-center gap-1">
              {diff.siteName} <ExternalLink className="w-3 h-3" />
            </a>
            <span className="text-muted-foreground text-sm">·</span>
            <span className="text-muted-foreground text-sm">
              {format(new Date(diff.checkedAt), "MMM d, yyyy 'at' HH:mm:ss")}
            </span>
          </div>
        </div>
      </div>

      {/* Summary */}
      <div className="bg-card border border-border rounded-xl p-6 flex flex-wrap items-center gap-6 shadow-lg">
        <div className="flex items-center gap-2">
          {diff.changeType === "major" ? (
            <AlertTriangle className="w-5 h-5 text-destructive" />
          ) : (
            <AlertTriangle className="w-5 h-5 text-chart-5" />
          )}
          <span className="font-semibold">
            {diff.changeType ? (
              <Badge variant="outline" className={`text-sm ${diff.changeType === "major" ? "border-destructive/40 text-destructive" : "border-chart-5/40 text-chart-5"}`}>
                {diff.changeType.toUpperCase()} CHANGE
              </Badge>
            ) : (
              <Badge variant="outline" className="text-sm">NO CHANGE</Badge>
            )}
          </span>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-1.5">
            <div className="w-3 h-3 rounded-sm bg-chart-4/50 border border-chart-4/50" />
            <span className="text-sm font-mono text-chart-4">+{totalAdded} added</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-3 h-3 rounded-sm bg-destructive/50 border border-destructive/50" />
            <span className="text-sm font-mono text-destructive">-{totalRemoved} removed</span>
          </div>
        </div>
      </div>

      {/* Diff Content */}
      <div className="bg-card border border-border rounded-xl overflow-hidden shadow-lg">
        <div className="flex items-center justify-between px-4 py-3 border-b border-border bg-muted/30">
          <span className="text-sm font-medium font-mono text-muted-foreground">
            Snapshot #{diff.snapshotId} — {diff.siteUrl}
          </span>
        </div>

        {diff.diffHunks.length === 0 ? (
          <div className="p-12 text-center">
            <Equal className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
            <p className="text-muted-foreground">No differences found</p>
          </div>
        ) : (
          <div className="font-mono text-sm overflow-x-auto">
            {diff.diffHunks.map((hunk, idx) => {
              const lines = hunk.content.split("\n").filter((l) => l !== "" || idx === diff.diffHunks.length - 1);
              return (
                <div key={idx}>
                  {lines.map((line, lineIdx) => (
                    <div
                      key={lineIdx}
                      className={`flex items-start px-4 py-0.5 border-b border-border/20 ${
                        hunk.type === "added"
                          ? "bg-chart-4/10 border-l-2 border-l-chart-4"
                          : hunk.type === "removed"
                          ? "bg-destructive/10 border-l-2 border-l-destructive"
                          : "bg-transparent"
                      }`}
                    >
                      <span className={`select-none mr-4 mt-0.5 ${
                        hunk.type === "added" ? "text-chart-4" : hunk.type === "removed" ? "text-destructive" : "text-muted-foreground/40"
                      }`}>
                        {hunk.type === "added" ? <Plus className="w-3.5 h-3.5" /> : hunk.type === "removed" ? <Minus className="w-3.5 h-3.5" /> : <span className="w-3.5 h-3.5 inline-block" />}
                      </span>
                      <span className={`whitespace-pre-wrap break-all ${
                        hunk.type === "added"
                          ? "text-chart-4"
                          : hunk.type === "removed"
                          ? "text-destructive"
                          : "text-muted-foreground"
                      }`}>
                        {line || " "}
                      </span>
                    </div>
                  ))}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
