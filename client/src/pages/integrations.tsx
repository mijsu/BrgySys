import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { format } from "date-fns";
import {
  Activity,
  Clock,
  User,
  FileText,
  CheckCircle,
  XCircle,
  RefreshCw,
  Loader2,
  Search,
} from "lucide-react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { subscribeToActivityLogs } from "@/lib/firestore";
import type { ActivityLog } from "@/lib/types";

export default function IntegrationsPage() {
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [filteredLogs, setFilteredLogs] = useState<ActivityLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [isLive, setIsLive] = useState(true);

  useEffect(() => {
    const unsubscribe = subscribeToActivityLogs((data) => {
      setLogs(data);
      setLoading(false);
    }, 100);

    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      setFilteredLogs(
        logs.filter(
          (log) =>
            log.action.toLowerCase().includes(query) ||
            log.userName?.toLowerCase().includes(query) ||
            log.details?.toLowerCase().includes(query)
        )
      );
    } else {
      setFilteredLogs(logs);
    }
  }, [logs, searchQuery]);

  const getActionIcon = (action: string) => {
    if (action.toLowerCase().includes("approved")) {
      return <CheckCircle className="h-4 w-4 text-emerald-500" />;
    }
    if (action.toLowerCase().includes("rejected")) {
      return <XCircle className="h-4 w-4 text-destructive" />;
    }
    if (action.toLowerCase().includes("submitted")) {
      return <FileText className="h-4 w-4 text-blue-500" />;
    }
    return <Activity className="h-4 w-4 text-muted-foreground" />;
  };

  const getActionBadge = (action: string) => {
    if (action.toLowerCase().includes("approved")) {
      return <Badge className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20">Approved</Badge>;
    }
    if (action.toLowerCase().includes("rejected")) {
      return <Badge variant="destructive">Rejected</Badge>;
    }
    if (action.toLowerCase().includes("submitted")) {
      return <Badge className="bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20">Submitted</Badge>;
    }
    return <Badge variant="outline">Activity</Badge>;
  };

  if (loading) {
    return (
      <DashboardLayout title="Activity Logs">
        <div className="flex h-[calc(100vh-3.5rem)] items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout title="Activity Logs">
      <div className="p-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-6"
        >
          <Card>
            <CardHeader>
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div>
                    <CardTitle className="flex items-center gap-2">
                      <Activity className="h-5 w-5" />
                      Activity Logs
                    </CardTitle>
                    <CardDescription>
                      Real-time system activity and user actions
                    </CardDescription>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <div className="flex items-center gap-2">
                    {isLive && (
                      <div className="flex items-center gap-1.5">
                        <span className="relative flex h-2 w-2">
                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                          <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                        </span>
                        <span className="text-xs text-emerald-600 dark:text-emerald-400">Live</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="mb-4">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    placeholder="Search logs..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-10"
                    data-testid="input-search-logs"
                  />
                </div>
              </div>

              <ScrollArea className="h-[calc(100vh-20rem)]">
                <div className="relative">
                  <div className="absolute left-4 top-0 bottom-0 w-px bg-border" />
                  
                  <div className="space-y-4">
                    {filteredLogs.length === 0 ? (
                      <div className="flex flex-col items-center justify-center py-12 text-center">
                        <Activity className="h-12 w-12 text-muted-foreground/30" />
                        <p className="mt-4 text-muted-foreground">No activity logs found</p>
                      </div>
                    ) : (
                      <AnimatePresence>
                        {filteredLogs.map((log, index) => (
                          <motion.div
                            key={log.id}
                            initial={{ opacity: 0, x: -20 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: -20 }}
                            transition={{ delay: index * 0.02 }}
                            className="relative pl-10"
                            data-testid={`log-item-${log.id}`}
                          >
                            <div className="absolute left-2.5 top-2 flex h-3 w-3 items-center justify-center rounded-full border-2 border-background bg-muted">
                              <div className="h-1.5 w-1.5 rounded-full bg-muted-foreground" />
                            </div>

                            <Card className="overflow-visible">
                              <CardContent className="p-4">
                                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                                  <div className="flex items-start gap-3">
                                    <div className="mt-0.5">
                                      {getActionIcon(log.action)}
                                    </div>
                                    <div className="space-y-1">
                                      <div className="flex items-center gap-2 flex-wrap">
                                        <span className="font-medium">{log.action}</span>
                                        {getActionBadge(log.action)}
                                      </div>
                                      {log.details && (
                                        <p className="text-sm text-muted-foreground">
                                          {log.details}
                                        </p>
                                      )}
                                      <div className="flex items-center gap-3 text-xs text-muted-foreground">
                                        <div className="flex items-center gap-1">
                                          <User className="h-3 w-3" />
                                          <span>{log.userName || "System"}</span>
                                        </div>
                                        <div className="flex items-center gap-1">
                                          <Clock className="h-3 w-3" />
                                          <span>
                                            {log.timestamp?.toDate
                                              ? format(
                                                  log.timestamp.toDate(),
                                                  "MMM d, yyyy 'at' h:mm a"
                                                )
                                              : "N/A"}
                                          </span>
                                        </div>
                                      </div>
                                    </div>
                                  </div>
                                </div>
                              </CardContent>
                            </Card>
                          </motion.div>
                        ))}
                      </AnimatePresence>
                    )}
                  </div>
                </div>
              </ScrollArea>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </DashboardLayout>
  );
}
