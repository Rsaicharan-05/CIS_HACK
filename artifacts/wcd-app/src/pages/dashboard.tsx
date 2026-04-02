import { useGetWcdDashboard } from "@workspace/api-client-react";
import { Link } from "wouter";
import { 
  Activity, 
  AlertCircle, 
  ArrowRight, 
  CheckCircle2, 
  Clock, 
  Globe, 
  Layers, 
  ActivitySquare
} from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";

export default function Dashboard() {
  const { data: summary, isLoading, error } = useGetWcdDashboard();

  if (isLoading) {
    return (
      <div className="space-y-8 animate-in fade-in duration-500">
        <div className="flex flex-col gap-2">
          <Skeleton className="h-10 w-64" />
          <Skeleton className="h-5 w-96" />
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[1, 2, 3, 4].map(i => (
            <Skeleton key={i} className="h-32 w-full rounded-lg" />
          ))}
        </div>

        <div className="space-y-4">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-[400px] w-full rounded-lg" />
        </div>
      </div>
    );
  }

  if (error || !summary) {
    return (
      <div className="flex flex-col items-center justify-center h-[60vh] text-center space-y-4">
        <div className="w-16 h-16 rounded-full bg-destructive/10 flex items-center justify-center text-destructive">
          <AlertCircle className="w-8 h-8" />
        </div>
        <h2 className="text-2xl font-bold tracking-tight">System Offline</h2>
        <p className="text-muted-foreground max-w-md">
          Unable to establish connection to monitoring systems. 
          Please check your network and try again.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex flex-col gap-1">
        <h1 className="text-3xl font-bold tracking-tight">Command Center</h1>
        <p className="text-muted-foreground">Overview of your monitored web assets.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard 
          title="Active Targets" 
          value={summary.activeSites} 
          total={summary.totalSites}
          icon={Globe}
          trend="Tracking"
          color="text-primary"
          bg="bg-primary/10"
          border="border-primary/20"
        />
        <StatCard 
          title="Recent Detections" 
          value={summary.sitesWithChanges} 
          icon={ActivitySquare}
          trend="Sites changed"
          color="text-secondary"
          bg="bg-secondary/10"
          border="border-secondary/20"
        />
        <StatCard 
          title="Total Snapshots" 
          value={summary.totalSnapshots} 
          icon={Layers}
          trend="Versions stored"
          color="text-accent-foreground"
          bg="bg-accent/50"
          border="border-accent"
        />
        <StatCard 
          title="System Errors" 
          value={summary.sitesWithErrors} 
          icon={AlertCircle}
          trend="Targets failing"
          color={summary.sitesWithErrors > 0 ? "text-destructive" : "text-green-500"}
          bg={summary.sitesWithErrors > 0 ? "bg-destructive/10" : "bg-green-500/10"}
          border={summary.sitesWithErrors > 0 ? "border-destructive/20" : "border-green-500/20"}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold tracking-tight">Detection Log</h2>
            <Badge variant="outline" className="font-mono bg-background">
              {summary.majorChangesToday} major today
            </Badge>
          </div>
          
          <div className="border border-border bg-card rounded-lg overflow-hidden shadow-sm">
            {summary.recentActivity.length === 0 ? (
              <div className="p-12 text-center flex flex-col items-center justify-center text-muted-foreground">
                <CheckCircle2 className="w-12 h-12 mb-4 text-primary/40 opacity-50" />
                <p>All clear. No recent anomalies detected.</p>
              </div>
            ) : (
              <div className="divide-y divide-border">
                {summary.recentActivity.map((activity) => (
                  <div key={`${activity.siteId}-${activity.snapshotId}`} className="p-4 hover:bg-muted/50 transition-colors flex items-center justify-between group">
                    <div className="flex items-start gap-4">
                      <div className={`mt-1 w-2 h-2 rounded-full ${
                        activity.changeType === 'major' ? 'bg-secondary animate-pulse' : 'bg-primary'
                      }`} />
                      <div>
                        <Link href={`/sites/${activity.siteId}`} className="font-medium hover:text-primary transition-colors flex items-center gap-2">
                          {activity.siteName}
                        </Link>
                        <div className="text-sm text-muted-foreground font-mono mt-1 flex items-center gap-3">
                          <span className="flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {formatDistanceToNow(new Date(activity.checkedAt), { addSuffix: true })}
                          </span>
                          <span className="text-green-500">+{activity.addedLines}</span>
                          <span className="text-destructive">-{activity.removedLines}</span>
                        </div>
                      </div>
                    </div>
                    <Link href={`/diff/${activity.snapshotId}`}>
                      <div className="opacity-0 group-hover:opacity-100 transition-opacity p-2 rounded-md bg-primary/10 text-primary hover:bg-primary/20 cursor-pointer">
                        <ArrowRight className="w-4 h-4" />
                      </div>
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="space-y-6">
          <h2 className="text-xl font-semibold tracking-tight">Quick Actions</h2>
          <div className="grid grid-cols-1 gap-4">
            <Link href="/sites/new">
              <div className="p-4 border border-primary/30 bg-primary/5 rounded-lg hover:bg-primary/10 hover:border-primary/50 transition-all cursor-pointer group">
                <div className="font-medium text-primary flex items-center gap-2">
                  Add Target
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </div>
                <p className="text-sm text-muted-foreground mt-1">Begin monitoring a new URL.</p>
              </div>
            </Link>
            <Link href="/sites">
              <div className="p-4 border border-border bg-card rounded-lg hover:bg-muted/50 transition-all cursor-pointer group">
                <div className="font-medium flex items-center gap-2">
                  View All Targets
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </div>
                <p className="text-sm text-muted-foreground mt-1">Manage existing monitors.</p>
              </div>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

function StatCard({ 
  title, 
  value, 
  total,
  icon: Icon, 
  trend,
  color,
  bg,
  border
}: { 
  title: string; 
  value: number | string; 
  total?: number;
  icon: any; 
  trend: string;
  color: string;
  bg: string;
  border: string;
}) {
  return (
    <div className={`p-6 rounded-xl border ${border} bg-card/50 backdrop-blur-sm relative overflow-hidden group`}>
      <div className={`absolute -right-6 -top-6 w-24 h-24 rounded-full ${bg} blur-2xl group-hover:blur-xl transition-all duration-500`}></div>
      <div className="relative z-10">
        <div className="flex justify-between items-start mb-4">
          <p className="text-sm font-medium text-muted-foreground">{title}</p>
          <div className={`p-2 rounded-md ${bg} ${color}`}>
            <Icon className="w-4 h-4" />
          </div>
        </div>
        <div className="flex items-baseline gap-2">
          <h3 className="text-3xl font-bold tracking-tighter">{value}</h3>
          {total !== undefined && (
            <span className="text-muted-foreground">/ {total}</span>
          )}
        </div>
        <p className="text-xs text-muted-foreground mt-2 font-mono uppercase tracking-wider">{trend}</p>
      </div>
    </div>
  );
}
