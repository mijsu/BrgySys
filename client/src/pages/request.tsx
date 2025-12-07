import { useState, useRef } from "react";
import { useLocation } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { motion } from "framer-motion";
import {
  FileText,
  Upload,
  Loader2,
  CheckCircle,
  X,
  Copy,
  ArrowLeft,
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { DashboardLayout } from "@/components/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import { createClearanceRequest, uploadFile } from "@/lib/firestore";
import { Link } from "wouter";

const requestSchema = z.object({
  purpose: z.string().min(1, "Please select a purpose"),
  additionalDetails: z.string().optional(),
  agreeToTerms: z.boolean().refine((val) => val === true, {
    message: "You must agree to the terms and conditions",
  }),
});

type RequestFormData = z.infer<typeof requestSchema>;

const purposes = [
  "Employment",
  "Business Permit",
  "Travel / Passport Application",
  "School Requirements",
  "Bank Account Opening",
  "Police Clearance Requirement",
  "Court / Legal Requirement",
  "Loan Application",
  "Residency Verification",
  "Other",
];

export default function RequestPage() {
  const { user, userProfile } = useAuth();
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const [isLoading, setIsLoading] = useState(false);
  const [files, setFiles] = useState<File[]>([]);
  const [uploadedUrls, setUploadedUrls] = useState<string[]>([]);
  const [referenceNo, setReferenceNo] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const form = useForm<RequestFormData>({
    resolver: zodResolver(requestSchema),
    defaultValues: {
      purpose: "",
      additionalDetails: "",
      agreeToTerms: false,
    },
  });

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const newFiles = Array.from(event.target.files || []);
    setFiles((prev) => [...prev, ...newFiles].slice(0, 5));
  };

  const removeFile = (index: number) => {
    setFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (data: RequestFormData) => {
    if (!user || !userProfile) return;

    setIsLoading(true);
    try {
      const attachmentUrls: string[] = [];
      for (const file of files) {
        const url = await uploadFile(
          file,
          `requests/${user.uid}/${Date.now()}-${file.name}`
        );
        attachmentUrls.push(url);
      }

      const requestId = await createClearanceRequest(
        user.uid,
        userProfile.name,
        userProfile.email,
        data.purpose + (data.additionalDetails ? `: ${data.additionalDetails}` : ""),
        attachmentUrls,
        {
          address: userProfile.address,
          purok: userProfile.purok,
          houseNo: userProfile.houseNo,
          streetName: userProfile.streetName,
          photoURL: userProfile.photoURL,
          lastName: userProfile.lastName,
          firstName: userProfile.firstName,
          middleName: userProfile.middleName,
        }
      );

      const refNo = `BC-${new Date().toISOString().slice(0, 10).replace(/-/g, "")}-${requestId.slice(-6).toUpperCase()}`;
      setReferenceNo(refNo);

      toast({
        title: "Request submitted",
        description: "Your clearance request has been submitted successfully.",
      });
    } catch (error: any) {
      toast({
        title: "Submission failed",
        description: error.message || "Please try again later.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const copyReferenceNo = () => {
    if (referenceNo) {
      navigator.clipboard.writeText(referenceNo);
      toast({
        title: "Copied",
        description: "Reference number copied to clipboard.",
      });
    }
  };

  if (referenceNo) {
    return (
      <DashboardLayout title="Request Submitted">
        <div className="flex min-h-[calc(100vh-3.5rem)] items-center justify-center p-6">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="w-full max-w-md"
          >
            <Card className="border-emerald-500/20 bg-emerald-500/5">
              <CardContent className="flex flex-col items-center p-8 text-center">
                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500">
                  <CheckCircle className="h-8 w-8 text-white" />
                </div>
                <h2 className="mt-6 text-2xl font-bold" data-testid="text-success-title">
                  Request Submitted!
                </h2>
                <p className="mt-2 text-muted-foreground">
                  Your barangay clearance request has been submitted successfully.
                </p>

                <div className="mt-6 w-full rounded-lg bg-background p-4">
                  <p className="text-sm text-muted-foreground">Reference Number</p>
                  <div className="mt-1 flex items-center justify-center gap-2">
                    <span className="font-mono text-lg font-bold" data-testid="text-reference-no">
                      {referenceNo}
                    </span>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={copyReferenceNo}
                      data-testid="button-copy-reference"
                    >
                      <Copy className="h-4 w-4" />
                    </Button>
                  </div>
                </div>

                <p className="mt-4 text-sm text-muted-foreground">
                  Please save this reference number. You can use it to track the status of your request.
                </p>

                <div className="mt-6 flex gap-3">
                  <Button variant="outline" asChild>
                    <Link href="/dashboard" data-testid="button-back-dashboard">
                      <ArrowLeft className="mr-2 h-4 w-4" />
                      Dashboard
                    </Link>
                  </Button>
                  <Button
                    onClick={() => {
                      setReferenceNo(null);
                      setFiles([]);
                      form.reset();
                    }}
                    data-testid="button-new-request"
                  >
                    New Request
                  </Button>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout title="Request Clearance">
      <div className="p-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mx-auto max-w-2xl"
        >
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5" />
                Barangay Clearance Application
              </CardTitle>
              <CardDescription>
                Fill out the form below to request a barangay clearance certificate.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-6">
                  <FormField
                    control={form.control}
                    name="purpose"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Purpose of Clearance</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger data-testid="select-purpose">
                              <SelectValue placeholder="Select the purpose" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {purposes.map((purpose) => (
                              <SelectItem key={purpose} value={purpose}>
                                {purpose}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="additionalDetails"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Additional Details (Optional)</FormLabel>
                        <FormControl>
                          <Textarea
                            {...field}
                            placeholder="Provide any additional information about your request..."
                            className="min-h-[100px]"
                            data-testid="input-additional-details"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <div className="space-y-3">
                    <FormLabel>Supporting Documents (Optional)</FormLabel>
                    <div
                      className="flex cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed border-muted-foreground/25 p-6 transition-colors hover:border-muted-foreground/50"
                      onClick={() => fileInputRef.current?.click()}
                    >
                      <Upload className="h-8 w-8 text-muted-foreground/50" />
                      <p className="mt-2 text-sm font-medium">Click to upload files</p>
                      <p className="text-xs text-muted-foreground">
                        PDF, JPG, PNG (max 5 files, 10MB each)
                      </p>
                    </div>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*,.pdf"
                      multiple
                      className="hidden"
                      onChange={handleFileChange}
                      data-testid="input-file-upload"
                    />

                    {files.length > 0 && (
                      <div className="space-y-2">
                        {files.map((file, index) => (
                          <div
                            key={index}
                            className="flex items-center justify-between rounded-lg border p-3"
                          >
                            <div className="flex items-center gap-2">
                              <FileText className="h-4 w-4 text-muted-foreground" />
                              <span className="text-sm truncate max-w-[200px]">{file.name}</span>
                            </div>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              onClick={() => removeFile(index)}
                              data-testid={`button-remove-file-${index}`}
                            >
                              <X className="h-4 w-4" />
                            </Button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <FormField
                    control={form.control}
                    name="agreeToTerms"
                    render={({ field }) => (
                      <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-lg border p-4">
                        <FormControl>
                          <Checkbox
                            checked={field.value}
                            onCheckedChange={field.onChange}
                            data-testid="checkbox-terms"
                          />
                        </FormControl>
                        <div className="space-y-1 leading-none">
                          <FormLabel className="cursor-pointer">
                            I agree to the terms and conditions
                          </FormLabel>
                          <p className="text-sm text-muted-foreground">
                            I certify that the information provided is true and correct.
                          </p>
                        </div>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <Button
                    type="submit"
                    className="w-full"
                    disabled={isLoading}
                    data-testid="button-submit-request"
                  >
                    {isLoading ? (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    ) : (
                      <FileText className="mr-2 h-4 w-4" />
                    )}
                    Submit Request
                  </Button>
                </form>
              </Form>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </DashboardLayout>
  );
}
