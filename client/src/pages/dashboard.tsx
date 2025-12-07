import { useEffect, useState } from "react";
import { Link } from "wouter";
import { motion } from "framer-motion";
import {
  FileText,
  ClipboardCheck,
  Clock,
  CheckCircle,
  XCircle,
  TrendingUp,
  ArrowRight,
  Loader2,
  Search,
  Users,
  Activity,
  AlertCircle,
  BarChart3,
  Shield,
  Calendar,
  Eye, // Import Eye icon
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { DashboardLayout } from "@/components/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { getDashboardStats, getUserRequests } from "@/lib/firestore";
import type { ClearanceRequest, DashboardStats } from "@/lib/types";
import { format } from "date-fns";

const container = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.1 },
  },
};

const item = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0 },
};

export default function DashboardPage() {
  const { user, userProfile } = useAuth();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [recentRequests, setRecentRequests] = useState<ClearanceRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");

  const isStaffOrAdmin = userProfile?.role === "staff" || userProfile?.role === "admin";
  const isAdmin = userProfile?.role === "admin";

  useEffect(() => {
    const fetchData = async () => {
      if (!user) return;
      try {
        const statsData = await getDashboardStats(isStaffOrAdmin ? undefined : user.uid);
        setStats(statsData);

        // For admin/staff, fetch all requests; for users, fetch only their requests
        let requestsData;
        if (isStaffOrAdmin) {
          // Import getAllRequests or create a function to get all requests
          const { collection, query, orderBy, limit, getDocs } = await import("firebase/firestore");
          const { db } = await import("@/lib/firebase");

          const requestsRef = collection(db, "requests");
          const q = query(requestsRef, orderBy("createdAt", "desc"), limit(5));
          const snapshot = await getDocs(q);

          requestsData = snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
          })) as ClearanceRequest[];
        } else {
          requestsData = await getUserRequests(user.uid);
        }

        setRecentRequests(requestsData.slice(0, 5));
      } catch (error) {
        console.error("Error fetching dashboard data:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [user, userProfile, isStaffOrAdmin]);

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "Approved":
        return <Badge className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20">{status}</Badge>;
      case "Rejected":
        return <Badge variant="destructive">{status}</Badge>;
      case "Validated":
        return <Badge className="bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20">{status}</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const adminStatCards = [
    {
      title: "Total System Requests",
      value: stats?.totalRequests || 0,
      icon: FileText,
      color: "from-brand to-brand-surface",
      bgColor: "bg-gradient-to-br from-card/10 to-card/10",
      iconBg: "bg-gradient-to-br from-brand to-brand-surface",
      description: "All-time requests",
      trend: "+12% from last month",
    },
    {
      title: "Pending Reviews",
      value: stats?.pendingRequests || 0,
      icon: Clock,
      color: "from-amber-500 to-orange-600",
      bgColor: "bg-gradient-to-br from-amber-500/10 to-orange-500/10",
      iconBg: "bg-gradient-to-br from-amber-500 to-orange-600",
      description: "Awaiting validation",
      trend: "Requires attention",
    },
    {
      title: "Approved Today",
      value: stats?.approvedRequests || 0,
      icon: CheckCircle,
      color: "from-brand to-brand-surface",
      bgColor: "bg-gradient-to-br from-card/10 to-card/10",
      iconBg: "bg-gradient-to-br from-brand to-brand-surface",
      description: "Successfully processed",
      trend: "98% approval rate",
    },
    {
      title: "Rejected Cases",
      value: stats?.rejectedRequests || 0,
      icon: XCircle,
      color: "from-red-500 to-rose-600",
      bgColor: "bg-gradient-to-br from-red-500/10 to-rose-500/10",
      iconBg: "bg-gradient-to-br from-red-500 to-rose-600",
      description: "Declined requests",
      trend: "2% rejection rate",
    },
  ];

  const userStatCards = [
    {
      title: "My Requests",
      value: stats?.totalRequests || 0,
      icon: FileText,
      color: "from-blue-500 to-indigo-600",
      bgColor: "bg-blue-500/100",
    },
    {
      title: "In Progress",
      value: stats?.pendingRequests || 0,
      icon: Clock,
      color: "from-amber-500 to-orange-600",
      bgColor: "bg-amber-500/100",
    },
    {
      title: "Approved",
      value: stats?.approvedRequests || 0,
      icon: CheckCircle,
      color: "from-emerald-500 to-green-600",
      bgColor: "bg-emerald-500/100",
    },
    {
      title: "Rejected",
      value: stats?.rejectedRequests || 0,
      icon: XCircle,
      color: "from-red-500 to-rose-600",
      bgColor: "bg-red-500/100",
    },
  ];

  if (loading) {
    return (
      <DashboardLayout title="Dashboard">
        <div className="flex h-[calc(100vh-3.5rem)] items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </DashboardLayout>
    );
  }

  const filteredRequests = recentRequests.filter((request) => {
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    return (
      request.referenceNo.toLowerCase().includes(query) ||
      request.purpose.toLowerCase().includes(query)
    );
  });

  // Admin Dashboard Layout
  if (isStaffOrAdmin) {
    return (
      <DashboardLayout title="Dashboard">
        <div className="min-h-screen bg-background dark:from-slate-950 dark:via-slate-900 dark:to-slate-900">
          <motion.div
            variants={container}
            initial="hidden"
            animate="show"
            className="p-6 space-y-6"
          >
            {/* Admin Header */}
            <motion.div variants={item} className="relative overflow-hidden rounded-2xl bg-brand p-8 text-white shadow-2xl">
              <div className="relative flex items-start justify-between">
                <div>
                  <div className="flex items-center gap-3 mb-2">
                            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-card/20 backdrop-blur-sm">
                              <Shield className="h-6 w-6" />
                            </div>
                            <Badge className="bg-card/20 text-white border-card/30">
                      {isAdmin ? "Administrator" : "Staff"}
                    </Badge>
                  </div>
                  <h1 className="text-3xl font-bold mb-2" data-testid="text-welcome">
                    Welcome back, {userProfile?.name || "Admin"}
                  </h1>
                  <p className="text-muted-foreground text-lg max-w-2xl">
                    Monitor and manage the barangay clearance system. You have full access to validate requests, manage records, and oversee system operations.
                  </p>
                </div>
                <div className="hidden lg:flex items-center gap-2 text-sm">
                  <Calendar className="h-4 w-4" />
                  {format(new Date(), "EEEE, MMMM d, yyyy")}
                </div>
              </div>
            </motion.div>

            {/* Admin Stats Grid */}
            <motion.div variants={item} className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
              {adminStatCards.map((stat) => (
                <Card key={stat.title} className="relative overflow-hidden border-0 shadow-lg hover:shadow-xl transition-all duration-300 hover:-translate-y-1">
                  <div className={`absolute inset-0 ${stat.bgColor} opacity-40`} />
                  <CardContent className="relative p-6">
                    <div className="flex items-start justify-between mb-4">
                      <div className="space-y-1">
                        <p className="text-sm font-medium text-muted-foreground">{stat.title}</p>
                        <p className="text-4xl font-bold tracking-tight" data-testid={`stat-${stat.title.toLowerCase().replace(/\s+/g, "-")}`}>
                          {stat.value}
                        </p>
                      </div>
                      <div className={`flex h-14 w-14 items-center justify-center rounded-xl ${stat.iconBg} shadow-lg`}>
                        <stat.icon className="h-7 w-7 text-white" />
                      </div>
                    </div>
                    <div className="space-y-1">
                      <p className="text-xs text-muted-foreground">{stat.description}</p>
                      <p className="text-xs font-medium text-emerald-600 dark:text-emerald-400">{stat.trend}</p>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </motion.div>

            {/* Admin Content Grid */}
            <div className="grid gap-6 lg:grid-cols-3">
              {/* Recent Requests - Spans 2 columns */}
              <motion.div variants={item} className="lg:col-span-2">
                <Card className="border-0 shadow-lg">
                  <CardHeader className="border-b bg-gradient-to-r from-slate-50 to-blue-50/50 dark:from-slate-900 dark:to-slate-800">
                    <div className="flex items-center justify-between">
                      <div>
                        <CardTitle className="text-2xl">System Activity</CardTitle>
                        <CardDescription className="mt-1">
                          Latest clearance requests across the barangay
                        </CardDescription>
                      </div>
                      <Button variant="outline" size="sm" asChild>
                        <Link href="/records">
                          View All
                          <ArrowRight className="ml-2 h-4 w-4" />
                        </Link>
                      </Button>
                    </div>
                  </CardHeader>
                  <CardContent className="p-6">
                    <div className="mb-4">
                      <div className="relative">
                        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                        <Input
                          placeholder="Search by reference number or purpose..."
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          className="pl-10"
                          data-testid="input-search-reference"
                        />
                      </div>
                    </div>
                    {filteredRequests.length === 0 ? (
                      <div className="flex flex-col items-center justify-center py-12 text-center">
                        <div className="rounded-full bg-blue-500/10 p-4 mb-4">
                          <FileText className="h-8 w-8 text-blue-500" />
                        </div>
                        <p className="text-lg font-medium text-muted-foreground">No requests found</p>
                        <p className="text-sm text-muted-foreground mt-1">System requests will appear here</p>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {filteredRequests.map((request) => (
                          <div
                            key={request.id}
                            className="flex items-center justify-between rounded-lg border p-4 transition-all hover:shadow-md hover:border-blue-300 dark:hover:border-blue-700"
                            data-testid={`request-item-${request.id}`}
                          >
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-3 flex-wrap mb-2">
                                <span className="font-mono text-sm font-semibold truncate bg-slate-100 dark:bg-slate-800 px-2 py-1 rounded">
                                  {request.referenceNo}
                                </span>
                                {getStatusBadge(request.status)}
                              </div>
                              <p className="text-sm text-muted-foreground truncate">
                                {request.purpose}
                              </p>
                              {request.userName && (
                                <p className="text-xs text-muted-foreground mt-1">
                                  Submitted by: {request.userName}
                                </p>
                              )}
                            </div>
                            <div className="ml-4 text-right text-sm text-muted-foreground whitespace-nowrap">
                              {request.createdAt?.toDate
                                ? format(request.createdAt.toDate(), "MMM d, yyyy")
                                : "N/A"}
                            </div>
                            {request.clearanceId && (
                              <div className="ml-4">
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  className="h-8 w-8 p-0"
                                  asChild
                                >
                                  <Link href={`/clearance/${request.clearanceId}`}>
                                    <Eye className="h-4 w-4" />
                                  </Link>
                                </Button>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>
              </motion.div>

              {/* Admin Sidebar */}
              <div className="space-y-6">
                <motion.div variants={item}>
                  <Card className="border-0 shadow-lg">
                    <CardHeader className="border-b">
                      <CardTitle className="flex items-center gap-2">
                        <Activity className="h-5 w-5 text-blue-500" />
                        Quick Actions
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="p-6 space-y-3">
                      <Button className="w-full justify-start h-12 bg-gradient-to-r from-brand to-brand-surface hover:brightness-95" asChild>
                        <Link href="/validate" data-testid="button-validate-requests">
                          <ClipboardCheck className="mr-3 h-5 w-5" />
                          Validate Requests
                        </Link>
                      </Button>
                      <Button variant="outline" className="w-full justify-start h-12" asChild>
                        <Link href="/records" data-testid="button-view-records">
                          <FileText className="mr-3 h-5 w-5" />
                          View All Records
                        </Link>
                      </Button>
                      <Button variant="outline" className="w-full justify-start h-12" asChild>
                        <Link href="/integrations" data-testid="button-activity-logs">
                          <BarChart3 className="mr-3 h-5 w-5" />
                          Activity Logs
                        </Link>
                      </Button>
                    </CardContent>
                  </Card>
                </motion.div>

                <motion.div variants={item}>
                  <Card className="border-0 shadow-lg bg-gradient-to-br from-amber-500/10 via-orange-500/10 to-red-500/10 border-amber-500/20">
                    <CardContent className="p-6">
                      <div className="flex items-start gap-4">
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 shadow-lg">
                          <AlertCircle className="h-6 w-6 text-white" />
                        </div>
                        <div>
                          <h3 className="font-semibold text-lg mb-1">Pending Reviews</h3>
                          <p className="text-sm text-muted-foreground mb-3">
                            You have {stats?.pendingRequests || 0} requests awaiting validation. Review them to keep the system running smoothly.
                          </p>
                          <Button size="sm" variant="outline" asChild>
                            <Link href="/validate">
                              Review Now
                              <ArrowRight className="ml-2 h-3 w-3" />
                            </Link>
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>

                <motion.div variants={item}>
                  <Card className="border-0 shadow-lg bg-gradient-to-br from-card/10 to-card/10 border-card/20">
                    <CardContent className="p-6">
                      <div className="flex items-start gap-4">
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-brand to-brand-surface shadow-lg">
                          <Users className="h-6 w-6 text-white" />
                        </div>
                        <div>
                          <h3 className="font-semibold text-lg mb-1">System Overview</h3>
                          <p className="text-sm text-muted-foreground">
                            As an {isAdmin ? "administrator" : "staff member"}, you have full access to validate requests, manage records, and monitor all system activity.
                          </p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              </div>
            </div>
          </motion.div>
        </div>
      </DashboardLayout>
    );
  }

  // Citizen Dashboard Layout
  return (
    <DashboardLayout title="Dashboard">
      <div className="min-h-screen bg-background dark:from-slate-950 dark:to-slate-900">
        <motion.div
          variants={container}
          initial="hidden"
          animate="show"
          className="p-6 space-y-6"
        >
          {/* Citizen Header */}
          <motion.div variants={item} className="relative overflow-hidden rounded-2xl bg-brand p-8 text-white shadow-2xl">
            <div className="relative">
              <h1 className="text-3xl font-bold mb-2" data-testid="text-welcome">
                Welcome, {userProfile?.name || "User"}
              </h1>
              <p className="text-white/90 text-lg max-w-2xl">
                Track your clearance requests and manage your applications all in one place.
              </p>
            </div>
          </motion.div>

          {/* Citizen Stats */}
          <motion.div variants={item} className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {userStatCards.map((stat) => (
              <Card key={stat.title} className="hover:shadow-lg transition-all duration-300">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div className="space-y-1">
                      <p className="text-sm text-muted-foreground">{stat.title}</p>
                      <p className="text-3xl font-bold" data-testid={`stat-${stat.title.toLowerCase().replace(/\s+/g, "-")}`}>
                        {stat.value}
                      </p>
                    </div>
                    <div className={`flex h-12 w-12 items-center justify-center rounded-xl ${stat.bgColor}`}>
                      <stat.icon className={`h-6 w-6 text-white`} />
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </motion.div>

          <motion.div variants={item} className="grid gap-6 lg:grid-cols-3">
            <Card className="lg:col-span-2">
              <CardHeader>
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <div>
                    <CardTitle>My Recent Requests</CardTitle>
                    <CardDescription>
                      Track the status of your clearance applications
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="mb-4">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      placeholder="Search by reference number..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="pl-10"
                      data-testid="input-search-reference"
                    />
                  </div>
                </div>
                {filteredRequests.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-12 text-center">
                    <div className="rounded-full bg-emerald-500/10 p-6 mb-4">
                      <FileText className="h-12 w-12 text-emerald-500" />
                    </div>
                    <p className="text-lg font-semibold mb-2">No requests yet</p>
                    <p className="text-sm text-muted-foreground mb-4">Start by creating your first clearance request</p>
                    <Button className="bg-gradient-to-r from-brand to-brand-surface hover:brightness-95" asChild>
                      <Link href="/request" data-testid="link-new-request">
                        <FileText className="mr-2 h-4 w-4" />
                        Create Your First Request
                      </Link>
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {filteredRequests.map((request) => (
                      <div
                        key={request.id}
                        className="flex items-center justify-between rounded-lg border p-4 transition-all hover:shadow-md hover:border-emerald-300 dark:hover:border-emerald-700"
                        data-testid={`request-item-${request.id}`}
                      >
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-mono text-sm font-medium truncate bg-slate-100 dark:bg-slate-800 px-2 py-1 rounded">
                              {request.referenceNo}
                            </span>
                            {getStatusBadge(request.status)}
                          </div>
                          <p className="mt-1 text-sm text-muted-foreground truncate">
                            {request.purpose}
                          </p>
                        </div>
                        <div className="ml-4 text-right text-sm text-muted-foreground whitespace-nowrap">
                          {request.createdAt?.toDate
                            ? format(request.createdAt.toDate(), "MMM d, yyyy")
                            : "N/A"}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <TrendingUp className="h-5 w-5 text-emerald-500" />
                    Quick Actions
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <Button className="w-full justify-start h-12 bg-gradient-to-r from-red-500 to-teal-600 hover:from-emerald-700 hover:to-teal-700" asChild>
                    <Link href="/request" data-testid="button-apply-clearance">
                      <FileText className="mr-3 h-5 w-5" />
                      Apply for Clearance
                    </Link>
                  </Button>
                  <Button variant="outline" className="w-full justify-start h-12" asChild>
                    <Link href="/clearances" data-testid="button-view-clearances">
                      <ClipboardCheck className="mr-3 h-5 w-5" />
                      View My Clearances
                    </Link>
                  </Button>
                  <Button variant="outline" className="w-full justify-start h-12" asChild>
                    <Link href="/profile" data-testid="button-update-profile">
                      <Users className="mr-3 h-5 w-5" />
                      Update Profile
                    </Link>
                  </Button>
                </CardContent>
              </Card>

              <Card className="bg-gradient-to-br from-card/10 to-card/10 border-card/20">
                <CardContent className="p-6">
                  <div className="flex items-start gap-4">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-brand">
                      <ClipboardCheck className="h-5 w-5 text-white" />
                    </div>
                    <div>
                      <h3 className="font-semibold">Need Help?</h3>
                      <p className="mt-1 text-sm text-muted-foreground">
                        Visit our help center or contact support for assistance with your clearance applications.
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </motion.div>
        </motion.div>
      </div>
    </DashboardLayout>
  );
}