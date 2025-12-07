import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { format } from "date-fns";
import {
  ClipboardCheck,
  User,
  FileText,
  CheckCircle,
  XCircle,
  Loader2,
  Clock,
  Eye,
  Download,
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { DashboardLayout } from "@/components/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { subscribeToRequests, approveRequest, rejectRequest, getBarangaySettings } from "@/lib/firestore";
import type { ClearanceRequest, BarangaySettings } from "@/lib/types";
import { Shield } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";

export default function ValidatePage() {
  const { user, userProfile } = useAuth();
  const { toast } = useToast();
  const [requests, setRequests] = useState<ClearanceRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedRequest, setSelectedRequest] = useState<ClearanceRequest | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [actionLoading, setActionLoading] = useState<"approve" | "reject" | null>(null);
  const [showRejectDialog, setShowRejectDialog] = useState(false);
  const [showApproveDialog, setShowApproveDialog] = useState(false);
  const [barangaySettings, setBarangaySettings] = useState<BarangaySettings | null>(null);

  useEffect(() => {
    const unsubscribe = subscribeToRequests((data) => {
      const pending = data.filter((r) => r.status === "Pending" || r.status === "Validated");
      setRequests(pending);
      setLoading(false);
    });

    const loadSettings = async () => {
      const settings = await getBarangaySettings();
      setBarangaySettings(settings);
    };
    loadSettings();

    return () => unsubscribe();
  }, []);

  const handleApprove = async () => {
    if (!selectedRequest || !user || !userProfile) return;

    setActionLoading("approve");
    try {
      await approveRequest(selectedRequest, user.uid, userProfile.name);
      toast({
        title: "Request approved",
        description: `Clearance has been issued for ${selectedRequest.userName || "the applicant"}.`,
      });
      setSelectedRequest(null);
      setShowApproveDialog(false);
    } catch (error: any) {
      toast({
        title: "Approval failed",
        description: error.message || "Please try again later.",
        variant: "destructive",
      });
    } finally {
      setActionLoading(null);
    }
  };

  const handleReject = async () => {
    if (!selectedRequest || !user || !userProfile) return;

    setActionLoading("reject");
    try {
      await rejectRequest(selectedRequest, user.uid, userProfile.name, rejectReason);
      toast({
        title: "Request rejected",
        description: "The request has been rejected.",
      });
      setSelectedRequest(null);
      setShowRejectDialog(false);
      setRejectReason("");
    } catch (error: any) {
      toast({
        title: "Rejection failed",
        description: error.message || "Please try again later.",
        variant: "destructive",
      });
    } finally {
      setActionLoading(null);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "Validated":
        return <Badge className="bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20">{status}</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  if (loading) {
    return (
      <DashboardLayout title="Validate Requests">
        <div className="flex h-[calc(100vh-3.5rem)] items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout title="Validate Requests">
      <div className="flex h-[calc(100vh-3.5rem)]">
        <div className="w-full lg:w-1/3 border-r">
          <div className="p-4 border-b">
            <h2 className="font-semibold">Pending Requests</h2>
            <p className="text-sm text-muted-foreground">
              {requests.length} request{requests.length !== 1 ? "s" : ""} awaiting review
            </p>
          </div>
          <ScrollArea className="h-[calc(100vh-8rem)]">
            <div className="p-4 space-y-3">
              {requests.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 text-center">
                  <ClipboardCheck className="h-12 w-12 text-muted-foreground/50" />
                  <p className="mt-4 text-muted-foreground">No pending requests</p>
                </div>
              ) : (
                <AnimatePresence>
                  {requests.map((request) => (
                    <motion.div
                      key={request.id}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -20 }}
                    >
                      <Card
                        className={`cursor-pointer transition-all hover-elevate ${
                          selectedRequest?.id === request.id
                            ? "ring-2 ring-primary"
                            : ""
                        }`}
                        onClick={() => setSelectedRequest(request)}
                        data-testid={`request-card-${request.id}`}
                      >
                        <CardContent className="p-4">
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="font-mono text-sm font-medium">
                                  {request.referenceNo}
                                </span>
                                {getStatusBadge(request.status)}
                              </div>
                              <p className="mt-1 text-sm font-medium truncate">
                                {request.userName || "Unknown"}
                              </p>
                              <p className="text-sm text-muted-foreground truncate">
                                {request.purpose}
                              </p>
                            </div>
                            <div className="flex items-center gap-1 text-muted-foreground">
                              <Clock className="h-3 w-3" />
                              <span className="text-xs whitespace-nowrap">
                                {request.createdAt?.toDate
                                  ? format(request.createdAt.toDate(), "MMM d")
                                  : "N/A"}
                              </span>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    </motion.div>
                  ))}
                </AnimatePresence>
              )}
            </div>
          </ScrollArea>
        </div>

        <div className="hidden lg:flex flex-1 flex-col">
          {selectedRequest ? (
            <motion.div
              key={selectedRequest.id}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex flex-col h-full"
            >
              <div className="flex-1 overflow-auto p-6">
                <div className="max-w-4xl mx-auto space-y-6">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <h2 className="text-2xl font-bold" data-testid="text-request-title">
                        {selectedRequest.referenceNo}
                      </h2>
                      <p className="text-muted-foreground">
                        Submitted{" "}
                        {selectedRequest.createdAt?.toDate
                          ? format(selectedRequest.createdAt.toDate(), "MMMM d, yyyy 'at' h:mm a")
                          : "N/A"}
                      </p>
                    </div>
                    {getStatusBadge(selectedRequest.status)}
                  </div>

                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <User className="h-5 w-5" />
                        Applicant Information
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="grid gap-4 sm:grid-cols-2">
                        <div>
                          <p className="text-sm text-muted-foreground">Name</p>
                          <p className="font-medium" data-testid="text-applicant-name">
                            {selectedRequest.userName || "Unknown"}
                          </p>
                        </div>
                        <div>
                          <p className="text-sm text-muted-foreground">Email</p>
                          <p className="font-medium" data-testid="text-applicant-email">
                            {selectedRequest.userEmail || "Unknown"}
                          </p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <FileText className="h-5 w-5" />
                        Request Details
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div>
                        <p className="text-sm text-muted-foreground">Purpose</p>
                        <p className="font-medium" data-testid="text-request-purpose">
                          {selectedRequest.purpose}
                        </p>
                      </div>

                      {selectedRequest.attachments && selectedRequest.attachments.length > 0 && (
                        <div>
                          <p className="text-sm text-muted-foreground mb-2">Attachments</p>
                          <div className="space-y-2">
                            {selectedRequest.attachments.map((url, index) => (
                              <div
                                key={index}
                                className="flex items-center justify-between rounded-lg border p-3"
                              >
                                <div className="flex items-center gap-2">
                                  <FileText className="h-4 w-4 text-muted-foreground" />
                                  <span className="text-sm">Attachment {index + 1}</span>
                                </div>
                                <div className="flex gap-2">
                                  <Button variant="ghost" size="sm" asChild>
                                    <a href={url} target="_blank" rel="noopener noreferrer">
                                      <Eye className="h-4 w-4 mr-1" />
                                      View
                                    </a>
                                  </Button>
                                  <Button variant="ghost" size="sm" asChild>
                                    <a href={url} download>
                                      <Download className="h-4 w-4 mr-1" />
                                      Download
                                    </a>
                                  </Button>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </CardContent>
                  </Card>

                  {/* Clearance Preview */}
                  <Card className="overflow-hidden border-2">
                    <CardHeader>
                      <CardTitle>Clearance Preview</CardTitle>
                      <CardDescription>
                        Preview of how the clearance will look when approved
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="p-0">
                      {/* Header with red background */}
                      <div className="bg-[#8B2F2F] text-white p-4 border-b-4 border-black">
                        <div className="flex items-center justify-between">
                          <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center">
                            <img src="https://86d6adf2-c2d0-42d9-b504-ff247118ee2c-00-3n5hrz87drubb.pike.replit.dev/attached_assets/barangaylogo.png" alt="Barangay Logo" className="w-full h-full object-contain rounded-full" />
                          </div>

                          <div className="text-center flex-1 mx-4">
                            <p className="text-xs font-medium">Republic of the Philippines</p>
                            <h1 className="text-xl font-bold mt-1">BARANGAY PALINGON-TIPAS</h1>
                            <p className="text-xs">TAGUIG CITY</p>
                            <div className="mt-2 pt-2 border-t border-white/30">
                              <h2 className="text-sm font-bold">BARANGAY IDENTIFICATION AND CLEARANCE</h2>
                            </div>
                          </div>

                          <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center">
                            <img src="https://86d6adf2-c2d0-42d9-b504-ff247118ee2c-00-3n5hrz87drubb.pike.replit.dev/attached_assets/taguigcitylogo.png" alt="Taguig City Logo" className="w-full h-full object-contain rounded-full" />
                          </div>
                        </div>
                      </div>

                      {/* Main Content */}
                      <div className="p-4 space-y-3 border-2 border-black">
                        {/* Clearance Info Table */}
                        <div className="grid grid-cols-3 border border-black text-xs">
                          <div className="border-r border-black p-2">
                            <p className="font-bold">Barangay Clearance No.</p>
                            <p className="font-mono mt-1">{selectedRequest.referenceNo}</p>
                          </div>
                          <div className="border-r border-black p-2">
                            <p className="font-bold">Date of Issue</p>
                            <p className="mt-1">{format(new Date(), "MM/dd/yyyy")}</p>
                          </div>
                          <div className="p-2">
                            <p className="font-bold">Purpose of Clearance</p>
                            <p className="mt-1 uppercase text-red-700 font-semibold">{selectedRequest.purpose}</p>
                          </div>
                        </div>

                        {/* Personal Information */}
                        <div className="grid grid-cols-[1fr,auto] gap-3">
                          <div className="space-y-2">
                            {/* Name - Separated Fields */}
                            <div className="border border-black">
                              <div className="p-2 bg-gray-100">
                                <p className="text-xs font-bold">NAME</p>
                              </div>
                              <div className="grid grid-cols-3 divide-x divide-black border-t border-black text-xs">
                                <div className="p-2">
                                  <p className="font-bold mb-1">Last Name</p>
                                  <p className="text-xs uppercase">{selectedRequest.userLastName || "N/A"}</p>
                                </div>
                                <div className="p-2">
                                  <p className="font-bold mb-1">First Name</p>
                                  <p className="text-xs uppercase">{selectedRequest.userFirstName || "N/A"}</p>
                                </div>
                                <div className="p-2">
                                  <p className="font-bold mb-1">Middle Name</p>
                                  <p className="text-xs uppercase">{selectedRequest.userMiddleName || "N/A"}</p>
                                </div>
                              </div>
                            </div>

                            <div className="border border-black">
                              <div className="p-2 bg-gray-100">
                                <p className="text-xs font-bold">HOME ADDRESS</p>
                              </div>
                              <div className="grid grid-cols-4 divide-x divide-black border-t border-black text-xs">
                                <div className="p-2">
                                  <p className="font-bold mb-1">Purok</p>
                                  <p className="text-xs">{selectedRequest.userPurok || "N/A"}</p>
                                </div>
                                <div className="p-2">
                                  <p className="font-bold mb-1">House No.</p>
                                  <p className="text-xs">{selectedRequest.userHouseNo || "N/A"}</p>
                                </div>
                                <div className="p-2">
                                  <p className="font-bold mb-1">Street Name</p>
                                  <p className="text-xs">{selectedRequest.userStreetName || "N/A"}</p>
                                </div>
                                <div className="p-2">
                                  <p className="font-bold mb-1">Barangay</p>
                                  <p className="text-xs">{selectedRequest.userAddress || "N/A"}</p>
                                </div>
                              </div>
                            </div>
                          </div>

                          <div className="w-24 border-2 border-black flex flex-col bg-gray-100 shrink-0 h-fit">
                            <div className="h-32 flex items-center justify-center overflow-hidden bg-white">
                              {selectedRequest.userPhotoURL ? (
                                <img
                                  src={selectedRequest.userPhotoURL}
                                  alt="User Photo"
                                  className="w-full h-full object-cover"
                                  onError={(e) => {
                                    console.error("Image load error:", e);
                                    e.currentTarget.style.display = 'none';
                                  }}
                                />
                              ) : (
                                <div className="text-center p-2">
                                  <Shield className="h-8 w-8 mx-auto text-gray-400" />
                                  <p className="text-xs text-gray-500">Photo</p>
                                </div>
                              )}
                            </div>
                            <div className="border-t-2 border-black p-1 text-center bg-white h-12">
                              <p className="text-xs font-medium">Signature</p>
                            </div>
                          </div>
                        </div>

                        {/* Personal Data */}
                        <div className="border border-black mt-4">
                          <div className="p-2 bg-gray-100 print:bg-gray-100">
                            <p className="text-xs font-bold">DATA</p>
                          </div>
                          <div className="grid grid-cols-3 divide-x divide-black border-t border-black text-xs">
                            <div className="p-2">
                              <p className="font-bold mb-1">Sex</p>
                              <p className="text-sm">{selectedRequest.userSex || "N/A"}</p>
                            </div>
                            <div className="p-2">
                              <p className="font-bold mb-1">Civil Status</p>
                              <p className="text-sm">{selectedRequest.userCivilStatus || "N/A"}</p>
                            </div>
                            <div className="p-2">
                              <p className="font-bold mb-1">Age</p>
                              <p className="text-sm">{selectedRequest.userAge || "N/A"}</p>
                            </div>
                          </div>
                          <div className="grid grid-cols-3 divide-x divide-black border-t border-black text-xs">
                            <div className="p-2">
                              <p className="font-bold mb-1">Date of Birth</p>
                              <p className="text-sm">{selectedRequest.userDateOfBirth || "N/A"}</p>
                            </div>
                            <div className="p-2">
                              <p className="font-bold mb-1">Religion</p>
                              <p className="text-sm">{selectedRequest.userReligion || "N/A"}</p>
                            </div>
                            <div className="p-2">
                              <p className="font-bold mb-1">Citizenship</p>
                              <p className="text-sm">{selectedRequest.userCitizenship || "N/A"}</p>
                            </div>
                          </div>
                        </div>

                        {/* Remarks */}
                        <div className="border border-black mt-4">
                          <div className="p-2 bg-gray-100">
                            <p className="text-xs font-bold">REMARKS</p>
                          </div>
                          <div className="p-2 border-t border-black text-center">
                            <p className="text-sm font-bold">NO DEROGATORY RECORD ON FILE</p>
                          </div>
                        </div>

                        {/* Signatures */}
                        <div className="grid grid-cols-3 gap-3 border border-black p-3">
                          <div className="text-center">
                            <p className="text-xs font-bold mb-2">Prepared By:</p>
                            <div className="pt-3">
                              <p className="text-xs font-semibold uppercase border-b border-black pb-1 mx-2">{barangaySettings?.clerkName || "BARANGAY CLERK"}</p>
                              <p className="text-xs mt-1">Barangay Clerk</p>
                            </div>
                          </div>
                          <div className="text-center">
                            <p className="text-xs font-bold mb-2">Attested By:</p>
                            <div className="pt-3">
                              <p className="text-xs font-semibold uppercase border-b border-black pb-1 mx-2">{barangaySettings?.kagawadName || "BARANGAY KAGAWAD"}</p>
                              <p className="text-xs mt-1">Barangay Kagawad</p>
                            </div>
                          </div>
                          <div className="text-center">
                            <p className="text-xs font-bold mb-2">Certified True & Correct:</p>
                            <div className="pt-3">
                              <p className="text-xs font-semibold uppercase border-b border-black pb-1 mx-2">{barangaySettings?.secretaryName || "BARANGAY SECRETARY"}</p>
                              <p className="text-xs mt-1">Barangay Secretary</p>
                            </div>
                          </div>
                        </div>

                        {/* Approval */}
                        <div className="text-center border border-black p-3">
                          <p className="text-xs font-bold mb-2">Approved By:</p>
                          <div className="pt-3 inline-block px-8">
                            <p className="text-sm font-bold uppercase border-b-2 border-black pb-1">{barangaySettings?.punongBarangay || userProfile?.name || "PUNONG BARANGAY"}</p>
                            <p className="text-xs font-semibold mt-1">Punong Barangay</p>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </div>

              <div className="border-t p-4">
                <div className="max-w-2xl mx-auto flex gap-3">
                  <Button
                    variant="outline"
                    className="flex-1 border-destructive text-destructive hover:bg-destructive hover:text-destructive-foreground"
                    onClick={() => setShowRejectDialog(true)}
                    disabled={actionLoading !== null}
                    data-testid="button-reject"
                  >
                    <XCircle className="mr-2 h-4 w-4" />
                    Reject
                  </Button>
                  <Button
                    className="flex-1 bg-emerald-600 hover:bg-emerald-700"
                    onClick={() => setShowApproveDialog(true)}
                    disabled={actionLoading !== null}
                    data-testid="button-approve"
                  >
                    <CheckCircle className="mr-2 h-4 w-4" />
                    Approve & Issue Clearance
                  </Button>
                </div>
              </div>
            </motion.div>
          ) : (
            <div className="flex flex-1 flex-col items-center justify-center text-center p-6">
              <ClipboardCheck className="h-16 w-16 text-muted-foreground/30" />
              <h3 className="mt-4 text-lg font-medium">Select a request</h3>
              <p className="text-muted-foreground">
                Click on a request from the list to view details and take action.
              </p>
            </div>
          )}
        </div>
      </div>

      <Dialog open={showApproveDialog} onOpenChange={setShowApproveDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Approve Request</DialogTitle>
            <DialogDescription>
              Are you sure you want to approve this clearance request for {selectedRequest?.userName}?
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowApproveDialog(false)}>
              Cancel
            </Button>
            <Button
              className="bg-emerald-600 hover:bg-emerald-700"
              onClick={handleApprove}
              disabled={actionLoading !== null}
              data-testid="button-confirm-approve"
            >
              {actionLoading === "approve" ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : null}
              Confirm Approval
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={showRejectDialog} onOpenChange={setShowRejectDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reject Request</DialogTitle>
            <DialogDescription>
              Please provide a reason for rejecting this request.
            </DialogDescription>
          </DialogHeader>
          <Textarea
            placeholder="Enter rejection reason..."
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
            className="min-h-[100px]"
            data-testid="input-reject-reason"
          />
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowRejectDialog(false)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleReject}
              disabled={!rejectReason.trim() || actionLoading !== null}
              data-testid="button-confirm-reject"
            >
              {actionLoading === "reject" ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : null}
              Confirm Rejection
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
}