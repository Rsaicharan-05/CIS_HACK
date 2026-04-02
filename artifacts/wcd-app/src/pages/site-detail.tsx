import {
  useGetWcdSite,
  useGetWcdSnapshots,
  useCheckWcdSiteNow,
  useDeleteWcdSite,
  useUpdateWcdSite,
  getGetWcdSiteQueryKey,
  getGetWcdSnapshotsQueryKey,
  getGetWcdSitesQueryKey,
  getGetWcdDashboardQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useRoute, useLocation, Link } from "wouter";
import { formatDistanceToNow, format } from "date-fns";
import {
  ArrowLeft, Globe, Clock, Mail, Play, Trash2,
  CheckCircle2, AlertTriangle, AlertCircle, History, ExternalLink,
  RefreshCw, Power,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { useState } from "react";

const STATUS_CONFIG = {
  unchanged: { label: "Unchanged", color: "bg-chart-4/20 text-chart-4 border-chart-4/30" },
  changed_minor: { label: "Minor Change", color: "bg-chart-5/20 text-chart-5 border-chart-5/30" },
  changed_major: { label: "Major Change", color: "bg-destructive/20 text-destructive border-destructive/30" },
  error: { label: "Error", color: "bg-destructive/20 text-destructive border-destructive/30" },
  pending: { label: "Pending", color: "bg-muted text-muted-foreground border-border" },
};

export default function SiteDetail() {
  const [, params] = useRoute("/sites/:id");
  const [, navigate] = useLocation();
  const siteId = Number(params?.id);
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [checking, setChecking] = useState(false);

  const { data: site, isLoading } = useGetWcdSite(siteId, {
    query: { enabled: !!siteId, queryKey: getGetWcdSiteQueryKey(siteId) },
  });
  const { data: snapshots } = useGetWcdSnapshots(siteId, {
    query: { enabled: !!siteId, queryKey: getGetWcdSnapshotsQueryKey(siteId) },
  });

  const checkNow = useCheckWcdSiteNow({
    mutation: {
      onSuccess: (result) => {
        setChecking(false);
        queryClient.invalidateQueries({ queryKey: getGetWcdSiteQueryKey(siteId) });
        queryClient.invalidateQueries({ queryKey: getGetWcdSnapshotsQueryKey(siteId) });
        queryClient.invalidateQueries({ queryKey: getGetWcdDashboardQueryKey() });
        if (result.error) {
          toast({ title: "Check failed", description: result.error, variant: "destructive" });
        } else if (result.changed) {
          toast({ title: "Change detected", description: `${result.addedLines} added, ${result.removedLines} removed (${result.changeType})` });
        } else {
          toast({ title: "No changes", description: "Site content is identical to last snapshot" });
        }
      },
      onError: () => { setChecking(false); },
    },
  });

  const deleteSite = useDeleteWcdSite({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetWcdSitesQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetWcdDashboardQueryKey() });
        toast({ title: "Target removed", description: "Site has been deleted" });
        navigate("/sites");
      },
    },
  });

  const toggleActive = useUpdateWcdSite({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetWcdSiteQueryKey(siteId) });
        queryClient.invalidateQueries({ queryKey: getGetWcdSitesQueryKey() });
      },
    },
  });

  const handleCheck = () => {
    setChecking(true);
    checkNow.mutate({ id: siteId });
  };

  if (isLoading) {
    return (
      <div className="space-y-6 animate-in fade-in duration-500">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-48 w-full rounded-xl" />
        <Skeleton className="h-64 w-full rounded-xl" />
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

  const statusCfg = STATUS_CONFIG[site.status as keyof typeof STATUS_CONFIG] || STATUS_CONFIG.pending;
  const recentSnapshots = (snapshots || []).slice(0, 5);

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-4">
          <Link href="/sites">
            <Button variant="ghost" size="icon" className="rounded-full">
              <ArrowLeft className="w-5 h-5" />
            </Button>
          </Link>
          <div>
            <h1 className="text-3xl font-bold tracking-tight">{site.name}</h1>
            <a href={site.url} target="_blank" rel="noopener noreferrer"
              className="flex items-center gap-1.5 text-primary hover:underline mt-1 text-sm font-mono">
              {site.url} <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            className="gap-2"
            onClick={() => toggleActive.mutate({ id: siteId, data: { isActive: !site.isActive } })}
          >
            <Power className="w-4 h-4" />
            {site.isActive ? "Pause" : "Resume"}
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="gap-2 border-destructive/40 text-destructive hover:bg-destructive/10"
            onClick={() => deleteSite.mutate({ id: siteId })}
          >
            <Trash2 className="w-4 h-4" />
            Delete
          </Button>
        </div>
      </div>

      {/* Status Card */}
      <div className="bg-card border border-border rounded-xl p-6 shadow-lg">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-6">
            <div>
              <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Status</p>
              <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-sm font-medium border ${statusCfg.color}`}>
                {statusCfg.label}
              </span>
            </div>
            <div>
              <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Last Checked</p>
              <p className="text-sm font-medium">
                {site.lastCheckedAt ? formatDistanceToNow(new Date(site.lastCheckedAt), { addSuffix: true }) : "Never"}
              </p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Interval</p>
              <p className="text-sm font-medium flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-primary" />
                Every {site.checkIntervalMinutes}m
              </p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Snapshots</p>
              <p className="text-sm font-medium">{site.snapshotCount} captured</p>
            </div>
          </div>
          <Button onClick={handleCheck} disabled={checking} className="gap-2 shrink-0">
            <RefreshCw className={`w-4 h-4 ${checking ? "animate-spin" : ""}`} />
            {checking ? "Scanning..." : "Scan Now"}
          </Button>
        </div>
        {site.alertEmail && (
          <div className="mt-4 pt-4 border-t border-border flex items-center gap-2 text-sm text-muted-foreground">
            <Mail className="w-4 h-4 text-primary" />
            Alert emails go to <span className="text-foreground font-mono">{site.alertEmail}</span>
          </div>
        )}
      </div>

      {/* Recent Snapshots */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold tracking-tight flex items-center gap-2">
            <History className="w-5 h-5 text-primary" />
            Recent Snapshots
          </h2>
          <Link href={`/sites/${siteId}/history`}>
            <Button variant="outline" size="sm" className="gap-1.5">
              View Full History
              <ArrowLeft className="w-3.5 h-3.5 rotate-180" />
            </Button>
          </Link>
        </div>

        {recentSnapshots.length === 0 ? (
          <div className="bg-card border border-border rounded-xl p-10 text-center">
            <Globe className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
            <p className="text-muted-foreground">No snapshots yet. Run a scan to capture the initial state.</p>
          </div>
        ) : (
          <div className="space-y-2">
            {recentSnapshots.map((snap) => (
              <Link key={snap.id} href={snap.addedLines + snap.removedLines > 0 ? `/diff/${snap.id}` : "#"}>
                <div className={`flex items-center justify-between p-4 bg-card border border-border rounded-lg transition-colors ${snap.addedLines + snap.removedLines > 0 ? "hover:border-primary/40 cursor-pointer" : "opacity-60"}`}>
                  <div className="flex items-center gap-3">
                    {snap.hasError ? (
                      <AlertCircle className="w-4 h-4 text-destructive" />
                    ) : snap.changeType === "major" ? (
                      <AlertTriangle className="w-4 h-4 text-destructive" />
                    ) : snap.changeType === "minor" ? (
                      <AlertTriangle className="w-4 h-4 text-chart-5" />
                    ) : (
                      <CheckCircle2 className="w-4 h-4 text-chart-4" />
                    )}
                    <div>
                      <p className="text-sm font-medium font-mono text-muted-foreground truncate max-w-[200px]">
                        {snap.contentHash.slice(0, 12)}...
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {format(new Date(snap.checkedAt), "MMM d, yyyy HH:mm")}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    {snap.addedLines > 0 && (
                      <span className="text-xs font-mono text-chart-4">+{snap.addedLines}</span>
                    )}
                    {snap.removedLines > 0 && (
                      <span className="text-xs font-mono text-destructive">-{snap.removedLines}</span>
                    )}
                    {snap.changeType && (
                      <Badge variant="outline" className={`text-xs ${snap.changeType === "major" ? "border-destructive/40 text-destructive" : "border-chart-5/40 text-chart-5"}`}>
                        {snap.changeType}
                      </Badge>
                    )}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
