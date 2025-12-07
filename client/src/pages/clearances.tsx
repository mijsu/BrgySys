import { useEffect, useState } from "react";
import { Link } from "wouter";
import { motion } from "framer-motion";
import { format } from "date-fns";
import {
  ClipboardCheck,
  FileText,
  Eye,
  Loader2,
  Calendar,
  QrCode,
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { DashboardLayout } from "@/components/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { getUserClearances } from "@/lib/firestore";
import type { Clearance } from "@/lib/types";

export default function ClearancesPage() {
  const { user } = useAuth();
  const [clearances, setClearances] = useState<Clearance[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchClearances = async () => {
      if (!user) return;
      try {
        const data = await getUserClearances(user.uid);
        setClearances(data);
      } catch (error) {
        console.error("Error fetching clearances:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchClearances();
  }, [user]);

  const isExpired = (validUntil: any) => {
    if (!validUntil?.toDate) return false;
    return validUntil.toDate() < new Date();
  };

  if (loading) {
    return (
      <DashboardLayout title="My Clearances">
        <div className="flex h-[calc(100vh-3.5rem)] items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout title="My Clearances">
      <div className="p-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-6"
        >
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold">My Clearances</h1>
              <p className="text-muted-foreground">
                View and download your issued barangay clearances.
              </p>
            </div>
            <Button asChild>
              <Link href="/request" data-testid="button-new-request">
                <FileText className="mr-2 h-4 w-4" />
                New Request
              </Link>
            </Button>
          </div>

          {clearances.length === 0 ? (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-12 text-center">
                <ClipboardCheck className="h-16 w-16 text-muted-foreground/30" />
                <h3 className="mt-4 text-lg font-medium">No clearances yet</h3>
                <p className="mt-2 text-muted-foreground max-w-sm">
                  You don't have any issued clearances. Submit a request to get started.
                </p>
                <Button className="mt-4" asChild>
                  <Link href="/request" data-testid="button-request-clearance">
                    Request Clearance
                  </Link>
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {clearances.map((clearance) => (
                <motion.div
                  key={clearance.id}
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                >
                  <Card className="overflow-visible hover-elevate transition-shadow" data-testid={`clearance-card-${clearance.id}`}>
                    <CardHeader className="pb-3">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <CardTitle className="font-mono text-lg">
                            {clearance.referenceNo}
                          </CardTitle>
                          <CardDescription className="mt-1">
                            {clearance.purpose}
                          </CardDescription>
                        </div>
                        {isExpired(clearance.validUntil) ? (
                          <Badge variant="destructive">Expired</Badge>
                        ) : (
                          <Badge className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20">
                            Valid
                          </Badge>
                        )}
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="flex items-center gap-4 text-sm">
                        <div className="flex items-center gap-1.5 text-muted-foreground">
                          <Calendar className="h-4 w-4" />
                          <span>
                            Issued:{" "}
                            {clearance.issuedAt?.toDate
                              ? format(clearance.issuedAt.toDate(), "MMM d, yyyy")
                              : "N/A"}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                        <QrCode className="h-4 w-4" />
                        <span>
                          Valid until:{" "}
                          {clearance.validUntil?.toDate
                            ? format(clearance.validUntil.toDate(), "MMM d, yyyy")
                            : "N/A"}
                        </span>
                      </div>
                      <Button className="w-full" variant="outline" asChild>
                        <Link href={`/clearance/${clearance.id}`} data-testid={`button-view-clearance-${clearance.id}`}>
                          <Eye className="mr-2 h-4 w-4" />
                          View Clearance
                        </Link>
                      </Button>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </div>
          )}
        </motion.div>
      </div>
    </DashboardLayout>
  );
}
