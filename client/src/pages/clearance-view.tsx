import { useEffect, useState, useRef } from "react";
import { useParams, useLocation } from "wouter";
import { motion } from "framer-motion";
import { format } from "date-fns";
import { QRCodeSVG } from "qrcode.react";
import {
  Shield,
  Printer,
  ArrowLeft,
  Loader2,
  FileText,
} from "lucide-react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { getClearance } from "@/lib/firestore";
import type { Clearance } from "@/lib/types";
import { Link } from "wouter";
import { useAuth } from "@/contexts/AuthContext";

export default function ClearanceViewPage() {
  const params = useParams<{ id: string }>();
  const [, setLocation] = useLocation();
  const { userProfile } = useAuth();
  const [clearance, setClearance] = useState<Clearance | null>(null);
  const [loading, setLoading] = useState(true);
  const printRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const fetchClearance = async () => {
      if (!params.id) return;
      try {
        const data = await getClearance(params.id);
        setClearance(data);
      } catch (error) {
        console.error("Error fetching clearance:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchClearance();
  }, [params.id]);

  const handlePrint = () => {
    window.print();
  };

  const handleBack = () => {
    // Navigate based on user role
    if (userProfile?.role === "staff" || userProfile?.role === "admin") {
      setLocation("/records");
    } else {
      setLocation("/clearances");
    }
  };

  const isExpired = (validUntil: any) => {
    if (!validUntil?.toDate) return false;
    return validUntil.toDate() < new Date();
  };

  if (loading) {
    return (
      <DashboardLayout title="Clearance">
        <div className="flex h-[calc(100vh-3.5rem)] items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </DashboardLayout>
    );
  }

  if (!clearance) {
    return (
      <DashboardLayout title="Clearance">
        <div className="flex h-[calc(100vh-3.5rem)] flex-col items-center justify-center text-center p-6">
          <FileText className="h-16 w-16 text-muted-foreground/30" />
          <h2 className="mt-4 text-xl font-semibold">Clearance Not Found</h2>
          <p className="mt-2 text-muted-foreground">
            The clearance you're looking for doesn't exist or has been removed.
          </p>
          <Button className="mt-4" asChild>
            <Link href="/dashboard">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Dashboard
            </Link>
          </Button>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout title="Barangay Identification and Clearance">
      <div className="p-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mx-auto max-w-4xl space-y-6"
        >
          <div className="flex items-center justify-between print:hidden">
            <Button variant="ghost" onClick={handleBack}>
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back
            </Button>
            <div className="flex gap-2">
              <Button variant="outline" onClick={handlePrint} data-testid="button-print">
                <Printer className="mr-2 h-4 w-4" />
                Print
              </Button>
            </div>
          </div>

          <Card className="overflow-hidden print:block print:shadow-none print:border-2 print:border-black" ref={printRef}>
            <CardContent className="p-0">
              {/* Header with red background */}
              <div className="bg-[#8B2F2F] text-white p-6 print:bg-[#8B2F2F] border-b-4 border-black">
                <div className="flex items-center justify-between">
                  {/* Left Logo - Barangay */}
                  <div className="w-20 h-20 bg-white rounded-full flex items-center justify-center overflow-hidden p-2">
                    <img src="https://86d6adf2-c2d0-42d9-b504-ff247118ee2c-00-3n5hrz87drubb.pike.replit.dev/attached_assets/barangaylogo.png" alt="Barangay Logo" className="w-full h-full object-contain" />
                  </div>

                  {/* Center Text */}
                  <div className="text-center flex-1 mx-4">
                    <p className="text-sm font-medium">Republic of the Philippines</p>
                    <h1 className="text-2xl font-bold mt-1">BARANGAY PALINGON-TIPAS</h1>
                    <p className="text-sm">TAGUIG CITY</p>
                    <div className="mt-2 pt-2 border-t border-white/30">
                      <h2 className="text-lg font-bold">BARANGAY IDENTIFICATION AND CLEARANCE</h2>
                    </div>
                  </div>

                  {/* Right Logo - Taguig City */}
                  <div className="w-20 h-20 bg-white rounded-full flex items-center justify-center overflow-hidden p-2">
                    <img src="https://86d6adf2-c2d0-42d9-b504-ff247118ee2c-00-3n5hrz87drubb.pike.replit.dev/attached_assets/taguigcitylogo.png" alt="Taguig City Logo" className="w-full h-full object-contain" />
                  </div>
                </div>
              </div>

              {/* Main Content */}
              <div className="p-6 space-y-4 border-2 border-black print:border-0">
                {/* Clearance Info Table */}
                <div className="grid grid-cols-3 border border-black text-sm">
                  <div className="border-r border-black p-2">
                    <p className="font-bold">Barangay Clearance No.</p>
                    <p className="font-mono mt-1" data-testid="text-reference">{clearance.referenceNo}</p>
                  </div>
                  <div className="border-r border-black p-2">
                    <p className="font-bold">Date of Issue</p>
                    <p className="mt-1" data-testid="text-issued-date">
                      {clearance.issuedAt?.toDate ? format(clearance.issuedAt.toDate(), "MM/dd/yyyy") : "N/A"}
                    </p>
                  </div>
                  <div className="p-2">
                    <p className="font-bold">Purpose of Clearance</p>
                    <p className="mt-1 uppercase text-red-700 font-semibold" data-testid="text-purpose">{clearance.purpose}</p>
                  </div>
                </div>

                {/* To Whom It May Concern */}
                <div className="border border-black p-3 bg-gray-50 print:bg-gray-50">
                  <p className="font-bold text-sm mb-2">TO WHOM IT MAY CONCERN:</p>
                  <p className="text-sm leading-relaxed">
                    This is to certify that the applicant/owner, is a bona fide resident of this BARANGAY, whose name, picture and right
                    thumb mark appear hereon has requested a RECORD CLEARANCE and the result/s is/are listed below:
                  </p>
                </div>

                {/* Personal Information */}
                <div className="grid grid-cols-[1fr,auto] gap-4">
                  <div className="space-y-3">
                    {/* Name - Separated Fields */}
                    <div className="border border-black">
                      <div className="p-2 bg-gray-100 print:bg-gray-100">
                        <p className="text-xs font-bold">NAME</p>
                      </div>
                      <div className="grid grid-cols-3 divide-x divide-black border-t border-black text-xs">
                        <div className="p-2">
                          <p className="font-bold mb-1">Last Name</p>
                          <p className="text-sm uppercase" data-testid="text-name">{clearance.userLastName || "N/A"}</p>
                        </div>
                        <div className="p-2">
                          <p className="font-bold mb-1">First Name</p>
                          <p className="text-sm uppercase">{clearance.userFirstName || "N/A"}</p>
                        </div>
                        <div className="p-2">
                          <p className="font-bold mb-1">Middle Name</p>
                          <p className="text-sm uppercase">{clearance.userMiddleName || "N/A"}</p>
                        </div>
                      </div>
                    </div>

                    {/* Home Address */}
                    <div className="border border-black">
                      <div className="p-2 bg-gray-100 print:bg-gray-100">
                        <p className="text-xs font-bold">HOME ADDRESS</p>
                      </div>
                      <div className="grid grid-cols-4 divide-x divide-black border-t border-black text-xs">
                        <div className="p-2">
                          <p className="font-bold mb-1">Purok</p>
                          <p className="text-sm">{clearance.userPurok || "N/A"}</p>
                        </div>
                        <div className="p-2">
                          <p className="font-bold mb-1">House No.</p>
                          <p className="text-sm">{clearance.userHouseNo || "N/A"}</p>
                        </div>
                        <div className="p-2">
                          <p className="font-bold mb-1">Street Name</p>
                          <p className="text-sm">{clearance.userStreetName || "N/A"}</p>
                        </div>
                        <div className="p-2">
                          <p className="font-bold mb-1">Barangay</p>
                          <p className="text-sm" data-testid="text-address">{clearance.userAddress || "N/A"}</p>
                        </div>
                      </div>
                    </div>

                    {/* Personal Data */}
                    <div className="border border-black">
                      <div className="p-2 bg-gray-100 print:bg-gray-100">
                        <p className="text-xs font-bold">DATA</p>
                      </div>
                      <div className="grid grid-cols-3 divide-x divide-black border-t border-black text-xs">
                        <div className="p-2">
                          <p className="font-bold mb-1">Sex</p>
                          <p className="text-sm">{clearance.userSex || "N/A"}</p>
                        </div>
                        <div className="p-2">
                          <p className="font-bold mb-1">Civil Status</p>
                          <p className="text-sm">{clearance.userCivilStatus || "N/A"}</p>
                        </div>
                        <div className="p-2">
                          <p className="font-bold mb-1">Age</p>
                          <p className="text-sm">{clearance.userAge || "N/A"}</p>
                        </div>
                      </div>
                      <div className="grid grid-cols-3 divide-x divide-black border-t border-black text-xs">
                        <div className="p-2">
                          <p className="font-bold mb-1">Date of Birth</p>
                          <p className="text-sm">{clearance.userDateOfBirth || "N/A"}</p>
                        </div>
                        <div className="p-2">
                          <p className="font-bold mb-1">Religion</p>
                          <p className="text-sm">{clearance.userReligion || "N/A"}</p>
                        </div>
                        <div className="p-2">
                          <p className="font-bold mb-1">Citizenship</p>
                          <p className="text-sm">{clearance.userCitizenship || "N/A"}</p>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Photo */}
                  <div className="w-28 border-2 border-black flex flex-col bg-gray-100 shrink-0 h-fit">
                    <div className="h-36 flex items-center justify-center overflow-hidden">
                      {clearance.userPhotoURL ? (
                        <img
                          src={clearance.userPhotoURL}
                          alt="User Photo"
                          className="w-full h-full object-cover"
                          data-testid="img-user-photo"
                        />
                      ) : (
                        <div className="text-center p-2">
                          <Shield className="h-10 w-10 mx-auto text-gray-400" />
                          <p className="text-xs text-gray-500">Photo</p>
                        </div>
                      )}
                    </div>
                    <div className="border-t-2 border-black p-2 text-center bg-white h-16">
                      <p className="text-xs font-medium mb-1">Signature</p>
                    </div>
                  </div>
                </div>

                {/* Remarks */}
                <div className="border border-black">
                  <div className="p-2 bg-gray-100 print:bg-gray-100">
                    <p className="text-xs font-bold">REMARKS</p>
                  </div>
                  <div className="p-3 border-t border-black text-center">
                    <p className="text-lg font-bold">NO DEROGATORY RECORD ON FILE</p>
                    <p className="text-xs mt-1 text-gray-600">State nature of case, where filed, status of case, etc.</p>
                  </div>
                </div>

                {/* Signatures */}
                <div className="grid grid-cols-3 gap-4 border border-black p-4">
                  <div className="text-center">
                    <p className="text-xs font-bold mb-2">Prepared By:</p>
                    <div className="pt-4">
                      <p className="text-sm font-semibold uppercase border-b border-black pb-1 mx-4">{clearance.clerkName || "BARANGAY CLERK"}</p>
                      <p className="text-xs mt-1">Barangay Clerk</p>
                    </div>
                  </div>
                  <div className="text-center">
                    <p className="text-xs font-bold mb-2">Attested By:</p>
                    <div className="pt-4">
                      <p className="text-sm font-semibold uppercase border-b border-black pb-1 mx-4">{clearance.kagawadName || "BARANGAY KAGAWAD"}</p>
                      <p className="text-xs mt-1">Barangay Kagawad</p>
                    </div>
                  </div>
                  <div className="text-center">
                    <p className="text-xs font-bold mb-2">Certified True & Correct:</p>
                    <div className="pt-4">
                      <p className="text-sm font-semibold uppercase border-b border-black pb-1 mx-4">{clearance.secretaryName || "BARANGAY SECRETARY"}</p>
                      <p className="text-xs mt-1">Barangay Secretary</p>
                    </div>
                  </div>
                </div>

                {/* Approval */}
                <div className="text-center border border-black p-4">
                  <p className="text-xs font-bold mb-2">Approved By:</p>
                  <div className="pt-4 inline-block px-12">
                    <p className="text-base font-bold uppercase border-b-2 border-black pb-1" data-testid="text-issued-by">{clearance.issuedBy}</p>
                    <p className="text-sm font-semibold mt-1">Punong Barangay</p>
                  </div>
                </div>

                {/* Footer Notes */}
                <div className="space-y-2 text-xs">
                  <ul className="list-disc pl-6 space-y-1">
                    <li className="font-bold">PERSONAL COPY</li>
                    <li>Not valid without Barangay Official's Signature</li>
                    <li>Not valid without Dry Seal</li>
                    <li className="font-semibold">
                      Valid until {clearance.validUntil?.toDate ? format(clearance.validUntil.toDate(), "MMMM dd, yyyy").toUpperCase() : "N/A"}
                    </li>
                  </ul>
                </div>

                {/* QR Code and Contact */}
                <div className="flex justify-between items-end border-t pt-4">
                  <div className="flex items-center gap-4">
                    <QRCodeSVG
                      // override QR destination to Barangay Facebook share page
                      value={"https://www.facebook.com/share/1AdSt19PHr/"}
                      size={80}
                      level="H"
                      className="border border-black"
                      data-testid="qr-code"
                    />
                    <div className="text-xs">
                      <p className="font-bold">Barangay Contact:</p>
                      <p>Tel. No: 8571-3789</p>
                      <p>Email: barangaypalingontipas@gmail.com</p>
                    </div>
                  </div>
                  <div className="text-xs text-right text-gray-500">
                    <p>System Generated: {format(new Date(), "MMM dd, yyyy, HH:mm")}</p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </DashboardLayout>
  );
}