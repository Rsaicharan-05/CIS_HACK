import {
  useGetWcdSite,
  useGetWcdSnapshots,
  getGetWcdSiteQueryKey,
  getGetWcdSnapshotsQueryKey,
} from "@workspace/api-client-react";
import { useRoute, Link } from "wouter";
import { format, formatDistanceToNow } from "date-fns";
import {
  ArrowLeft, CheckCircle2, AlertTriangle, AlertCircle, ChevronRight, History,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";

export default function SiteHistory() {
  const [, params] = useRoute("/sites/:id/history");
  const siteId = Number(params?.id);

  const { data: site, isLoading: siteLoading } = useGetWcdSite(siteId, {
    query: { enabled: !!siteId, queryKey: getGetWcdSiteQueryKey(siteId) },
  });
  const { data: snapshots, isLoading: snapsLoading } = useGetWcdSnapshots(siteId, {
    query: { enabled: !!siteId, queryKey: getGetWcdSnapshotsQueryKey(siteId) },
  });

  const isLoading = siteLoading || snapsLoading;

  if (isLoading) {
    return (
      <div className="space-y-4 animate-in fade-in duration-500">
        <Skeleton className="h-10 w-64" />
        {[1, 2, 3, 4, 5].map((i) => <Skeleton key={i} className="h-16 w-full rounded-lg" />)}
      </div>
    );
  }

  if (!site) {
    return (
      <div className="flex flex-col items-center justify-center h-64 space-y-4 text-center">
        <AlertCircle className="w-12 h-12 text-destructive" />
        <h2 className="text-xl font-bold">Site not found</h2>
        <Link href="/sites"><Button variant="outline">Back to Sites</Button></Link>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex items-center gap-4">
        <Link href={`/sites/${siteId}`}>
          <Button variant="ghost" size="icon" className="rounded-full">
            <ArrowLeft className="w-5 h-5" />
          </Button>
        </Link>
        <div>
          <h1 className="text-3xl font-bold tracking-tight flex items-center gap-3">
            <History className="w-7 h-7 text-primary" />
            Version History
          </h1>
          <p className="text-muted-foreground mt-1">{site.name}</p>
        </div>
      </div>

      {!snapshots || snapshots.length === 0 ? (
        <div className="bg-card border border-border rounded-xl p-12 text-center">
          <History className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
          <h3 className="text-lg font-semibold mb-2">No history yet</h3>
          <p className="text-muted-foreground">Run a scan to start capturing snapshots.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {/* Timeline header */}
          <div className="flex items-center gap-3 pb-2 border-b border-border">
            <span className="text-sm text-muted-foreground">{snapshots.length} snapshots</span>
          </div>

          {snapshots.map((snap, idx) => (
            <div key={snap.id} className="relative flex gap-4">
              {/* Timeline connector */}
              {idx < snapshots.length - 1 && (
                <div className="absolute left-[19px] top-12 bottom-0 w-px bg-border" />
              )}

              <div className="mt-4 shrink-0">
                {snap.hasError ? (
                  <div className="w-10 h-10 rounded-full bg-destructive/20 border border-destructive/30 flex items-center justify-center">
                    <AlertCircle className="w-5 h-5 text-destructive" />
                  </div>
                ) : snap.changeType === "major" ? (
                  <div className="w-10 h-10 rounded-full bg-destructive/20 border border-destructive/30 flex items-center justify-center">
                    <AlertTriangle className="w-5 h-5 text-destructive" />
                  </div>
                ) : snap.changeType === "minor" ? (
                  <div className="w-10 h-10 rounded-full bg-chart-5/20 border border-chart-5/30 flex items-center justify-center">
                    <AlertTriangle className="w-5 h-5 text-chart-5" />
                  </div>
                ) : (
                  <div className="w-10 h-10 rounded-full bg-chart-4/20 border border-chart-4/30 flex items-center justify-center">
                    <CheckCircle2 className="w-5 h-5 text-chart-4" />
                  </div>
                )}
              </div>

              <div className="flex-1 bg-card border border-border rounded-lg p-4 mb-2">
                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs text-muted-foreground">{snap.contentHash.slice(0, 16)}...</span>
                      {snap.changeType && (
                        <Badge variant="outline" className={`text-xs ${snap.changeType === "major" ? "border-destructive/40 text-destructive" : "border-chart-5/40 text-chart-5"}`}>
                          {snap.changeType}
                        </Badge>
                      )}
                      {idx === 0 && (
                        <Badge variant="outline" className="text-xs border-primary/40 text-primary">latest</Badge>
                      )}
                    </div>
                    <p className="text-sm font-medium">
                      {format(new Date(snap.checkedAt), "MMMM d, yyyy 'at' HH:mm:ss")}
                      <span className="text-muted-foreground ml-2 text-xs">
                        ({formatDistanceToNow(new Date(snap.checkedAt), { addSuffix: true })})
                      </span>
                    </p>
                    {snap.hasError && (
                      <p className="text-xs text-destructive">{snap.errorMessage}</p>
                    )}
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    {snap.addedLines > 0 && (
                      <span className="text-sm font-mono text-chart-4">+{snap.addedLines}</span>
                    )}
                    {snap.removedLines > 0 && (
                      <span className="text-sm font-mono text-destructive">-{snap.removedLines}</span>
                    )}
                    {(snap.addedLines + snap.removedLines) > 0 && (
                      <Link href={`/diff/${snap.id}`}>
                        <Button variant="outline" size="sm" className="gap-1.5 text-xs">
                          View Diff <ChevronRight className="w-3.5 h-3.5" />
                        </Button>
                      </Link>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
