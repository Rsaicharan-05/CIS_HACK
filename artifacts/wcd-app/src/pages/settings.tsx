import {
  useGetWcdSettings,
  useUpdateWcdSettings,
  getGetWcdSettingsQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Settings2, Mail, Server, Lock, Power, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";

export default function Settings() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { data: settings, isLoading } = useGetWcdSettings({
    query: { queryKey: getGetWcdSettingsQueryKey() },
  });

  const [form, setForm] = useState({
    smtpHost: "",
    smtpPort: 587,
    smtpUser: "",
    smtpPassword: "",
    smtpFrom: "",
    alertsEnabled: false,
  });

  useEffect(() => {
    if (settings) {
      setForm({
        smtpHost: settings.smtpHost,
        smtpPort: settings.smtpPort,
        smtpUser: settings.smtpUser,
        smtpPassword: "",
        smtpFrom: settings.smtpFrom,
        alertsEnabled: settings.alertsEnabled,
      });
    }
  }, [settings]);

  const updateSettings = useUpdateWcdSettings({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetWcdSettingsQueryKey() });
        toast({ title: "Settings saved", description: "Email alert configuration updated" });
      },
      onError: () => {
        toast({ title: "Save failed", description: "Could not update settings", variant: "destructive" });
      },
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateSettings.mutate({ data: form });
  };

  if (isLoading) {
    return (
      <div className="space-y-6 max-w-2xl mx-auto animate-in fade-in duration-500">
        <Skeleton className="h-10 w-48" />
        <Skeleton className="h-80 w-full rounded-xl" />
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto space-y-8 animate-in fade-in duration-500">
      <div>
        <h1 className="text-3xl font-bold tracking-tight flex items-center gap-3">
          <Settings2 className="w-7 h-7 text-primary" />
          Settings
        </h1>
        <p className="text-muted-foreground mt-1">Configure email alerts for major change detection</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Email Alerts Toggle */}
        <div className="bg-card border border-border rounded-xl p-6 shadow-lg">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-primary/20 flex items-center justify-center">
                <Power className="w-5 h-5 text-primary" />
              </div>
              <div>
                <h3 className="font-semibold">Email Alerts</h3>
                <p className="text-sm text-muted-foreground">Send email when major changes are detected</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setForm({ ...form, alertsEnabled: !form.alertsEnabled })}
              className={`relative w-12 h-6 rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 focus:ring-offset-background ${
                form.alertsEnabled ? "bg-primary" : "bg-muted"
              }`}
            >
              <span className={`absolute top-1 left-1 w-4 h-4 rounded-full bg-white shadow transition-transform ${form.alertsEnabled ? "translate-x-6" : ""}`} />
            </button>
          </div>
        </div>

        {/* SMTP Configuration */}
        <div className="bg-card border border-border rounded-xl p-6 space-y-5 shadow-lg">
          <h3 className="font-semibold flex items-center gap-2">
            <Server className="w-4 h-4 text-primary" />
            SMTP Configuration
          </h3>

          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2 sm:col-span-1 space-y-2">
              <Label htmlFor="smtpHost" className="text-sm">SMTP Host</Label>
              <Input
                id="smtpHost"
                placeholder="smtp.gmail.com"
                value={form.smtpHost}
                onChange={(e) => setForm({ ...form, smtpHost: e.target.value })}
                className="font-mono"
              />
            </div>
            <div className="col-span-2 sm:col-span-1 space-y-2">
              <Label htmlFor="smtpPort" className="text-sm">Port</Label>
              <Input
                id="smtpPort"
                type="number"
                value={form.smtpPort}
                onChange={(e) => setForm({ ...form, smtpPort: Number(e.target.value) })}
                className="font-mono"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="smtpUser" className="flex items-center gap-2 text-sm">
              <Mail className="w-3.5 h-3.5" />
              SMTP Username
            </Label>
            <Input
              id="smtpUser"
              type="email"
              placeholder="your@email.com"
              value={form.smtpUser}
              onChange={(e) => setForm({ ...form, smtpUser: e.target.value })}
              className="font-mono"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="smtpPassword" className="flex items-center gap-2 text-sm">
              <Lock className="w-3.5 h-3.5" />
              SMTP Password
              <span className="text-muted-foreground font-normal">(leave blank to keep existing)</span>
            </Label>
            <Input
              id="smtpPassword"
              type="password"
              placeholder="••••••••"
              value={form.smtpPassword}
              onChange={(e) => setForm({ ...form, smtpPassword: e.target.value })}
              className="font-mono"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="smtpFrom" className="text-sm">From Address</Label>
            <Input
              id="smtpFrom"
              type="email"
              placeholder="noreply@yourdomain.com"
              value={form.smtpFrom}
              onChange={(e) => setForm({ ...form, smtpFrom: e.target.value })}
              className="font-mono"
            />
            <p className="text-xs text-muted-foreground">The sender address shown in alert emails</p>
          </div>
        </div>

        <div className="bg-card border border-border rounded-xl p-4 flex items-start gap-3 text-sm text-muted-foreground">
          <CheckCircle2 className="w-4 h-4 text-primary shrink-0 mt-0.5" />
          <p>
            Alerts are only sent for <strong className="text-foreground">major</strong> changes — content changes that exceed 20 lines
            or contain keywords like "price", "urgent", "breaking", "launch", etc. Minor changes are tracked silently.
          </p>
        </div>

        <Button type="submit" disabled={updateSettings.isPending} className="gap-2">
          {updateSettings.isPending ? "Saving..." : "Save Settings"}
        </Button>
      </form>
    </div>
  );
}
