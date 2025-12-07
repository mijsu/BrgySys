import { useState, useRef, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { motion } from "framer-motion";
import { User, MapPin, Upload, Loader2, Camera, Save, FileText } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { DashboardLayout } from "@/components/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import { uploadFile, getBarangaySettings, updateBarangaySettings } from "@/lib/firestore";
import { db } from "@/lib/firebase";
import { doc, updateDoc } from "firebase/firestore";
import type { BarangaySettings } from "@/lib/types";

const profileSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  lastName: z.string().min(1, "Last name is required"),
  firstName: z.string().min(1, "First name is required"),
  middleName: z.string().optional(),
  address: z.string().min(5, "Address must be at least 5 characters"),
  purok: z.string().optional(),
  houseNo: z.string().optional(),
  streetName: z.string().optional(),
  sex: z.string().optional(),
  civilStatus: z.string().optional(),
  dateOfBirth: z.string().optional(),
  religion: z.string().optional(),
  citizenship: z.string().optional(),
  photoURL: z.string().optional(),
  idDocumentURL: z.string().optional(),
});

const barangayOfficialsSchema = z.object({
  clerkName: z.string().min(2, "Clerk name is required"),
  kagawadName: z.string().min(2, "Kagawad name is required"),
  secretaryName: z.string().min(2, "Secretary name is required"),
  punongBarangay: z.string().min(2, "Punong Barangay name is required"),
});

type ProfileFormData = z.infer<typeof profileSchema>;
type BarangayOfficialsFormData = z.infer<typeof barangayOfficialsSchema>;

export default function ProfilePage() {
  const { user, userProfile, updateUserProfile } = useAuth();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    const loadSettings = async () => {
      const settings = await getBarangaySettings();
      setBarangaySettings(settings);
      if (settings) {
        officialsForm.reset({
          clerkName: settings.clerkName,
          kagawadName: settings.kagawadName,
          secretaryName: settings.secretaryName,
          punongBarangay: settings.punongBarangay,
        });
      }
    };
    if (userProfile?.role === "admin") {
      loadSettings();
    }
  }, [userProfile?.role]);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [uploadingId, setUploadingId] = useState(false);
  const photoInputRef = useRef<HTMLInputElement>(null);
  const idInputRef = useRef<HTMLInputElement>(null);
  const [isLoadingOfficials, setIsLoadingOfficials] = useState(false);
  const [barangaySettings, setBarangaySettings] = useState<BarangaySettings | null>(null);

  const form = useForm<ProfileFormData>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      name: userProfile?.name || "",
      lastName: userProfile?.lastName || "",
      firstName: userProfile?.firstName || "",
      middleName: userProfile?.middleName || "",
      address: userProfile?.address || "",
      purok: userProfile?.purok || "",
      houseNo: userProfile?.houseNo || "",
      streetName: userProfile?.streetName || "",
      sex: userProfile?.sex || "",
      civilStatus: userProfile?.civilStatus || "",
      dateOfBirth: userProfile?.dateOfBirth || "",
      religion: userProfile?.religion || "",
      citizenship: userProfile?.citizenship || "",
      photoURL: userProfile?.photoURL || "",
      idDocumentURL: userProfile?.idDocumentURL || "",
    },
  });

  // Update form when userProfile changes
  useEffect(() => {
    if (userProfile) {
      const formData = {
        name: userProfile.name || "",
        lastName: userProfile.lastName || "",
        firstName: userProfile.firstName || "",
        middleName: userProfile.middleName || "",
        address: userProfile.address || "",
        purok: userProfile.purok || "",
        houseNo: userProfile.houseNo || "",
        streetName: userProfile.streetName || "",
        sex: userProfile.sex || "",
        civilStatus: userProfile.civilStatus || "",
        dateOfBirth: userProfile.dateOfBirth || "",
        religion: userProfile.religion || "",
        citizenship: userProfile.citizenship || "",
        photoURL: userProfile.photoURL || "",
        idDocumentURL: userProfile.idDocumentURL || "",
      };
      form.reset(formData);
    }
  }, [userProfile]);

  const officialsForm = useForm<BarangayOfficialsFormData>({
    resolver: zodResolver(barangayOfficialsSchema),
    defaultValues: {
      clerkName: "",
      kagawadName: "",
      secretaryName: "",
      punongBarangay: "",
    },
  });

  const handleSubmit = async (data: ProfileFormData) => {
    setIsLoading(true);
    try {
      // Prepare the update data
      const updateData = {
        name: data.name,
        lastName: data.lastName,
        firstName: data.firstName,
        middleName: data.middleName || "",
        address: data.address,
        purok: data.purok || "",
        houseNo: data.houseNo || "",
        streetName: data.streetName || "",
        sex: data.sex || "",
        civilStatus: data.civilStatus || "",
        dateOfBirth: data.dateOfBirth || "",
        religion: data.religion || "",
        citizenship: data.citizenship || "",
        photoURL: data.photoURL || "",
        idDocumentURL: data.idDocumentURL || "",
      };

      // Update in AuthContext
      await updateUserProfile(updateData);
      
      // Update in Firestore
      if (user) {
        await updateDoc(doc(db, "users", user.uid), updateData);
      }
      
      toast({
        title: "Profile updated",
        description: "Your profile has been successfully updated.",
      });
    } catch (error: any) {
      toast({
        title: "Update failed",
        description: error.message || "Please try again later.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handlePhotoUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Validate file size (max 1MB for base64 storage)
    if (file.size > 1024 * 1024) {
      toast({
        title: "File too large",
        description: "Please select an image smaller than 1MB.",
        variant: "destructive",
      });
      return;
    }

    setUploadingPhoto(true);
    try {
      const base64Url = await uploadFile(file, `users/${user?.uid}/photo`);
      form.setValue("photoURL", base64Url);
      toast({
        title: "Photo selected",
        description: "Click 'Save Changes' to update your profile photo.",
      });
    } catch (error: any) {
      toast({
        title: "Upload failed",
        description: error.message || "Please try again later.",
        variant: "destructive",
      });
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleIdUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file || !user) return;

    // Validate file size (max 1MB for base64 storage)
    if (file.size > 1024 * 1024) {
      toast({
        title: "File too large",
        description: "Please select a file smaller than 1MB.",
        variant: "destructive",
      });
      return;
    }

    setUploadingId(true);
    try {
      const base64Url = await uploadFile(file, `users/${user.uid}/id-document`);
      await updateUserProfile({ idDocumentURL: base64Url });
      await updateDoc(doc(db, "users", user.uid), { idDocumentURL: base64Url });
      toast({
        title: "ID document uploaded",
        description: "Your ID document has been uploaded successfully.",
      });
    } catch (error: any) {
      toast({
        title: "Upload failed",
        description: error.message || "Please try again later.",
        variant: "destructive",
      });
    } finally {
      setUploadingId(false);
    }
  };

  const handleOfficialsSubmit = async (data: BarangayOfficialsFormData) => {
    if (!user) return;
    setIsLoadingOfficials(true);
    try {
      await updateBarangaySettings(data, user.uid);
      toast({
        title: "Officials updated",
        description: "Barangay officials information has been updated successfully.",
      });
    } catch (error: any) {
      toast({
        title: "Update failed",
        description: error.message || "Please try again later.",
        variant: "destructive",
      });
    } finally {
      setIsLoadingOfficials(false);
    }
  };

  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  const getRoleBadgeVariant = () => {
    switch (userProfile?.role) {
      case "admin":
        return "default";
      case "staff":
        return "secondary";
      default:
        return "outline";
    }
  };

  return (
    <DashboardLayout title="Profile">
      <div className="px-4 py-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mx-auto max-w-6xl w-full space-y-6"
        >
          <div className="grid gap-6 md:grid-cols-3">
            <div className="md:col-span-1 flex flex-col gap-4 self-start">
              <Card>
                <CardContent className="flex flex-col items-center p-4">
                <Avatar className="h-24 w-24">
                  <AvatarImage src={form.watch("photoURL") || userProfile?.photoURL} />
                  <AvatarFallback className="bg-gradient-to-br from-blue-500 to-indigo-600 text-2xl text-white">
                    {userProfile?.name ? getInitials(userProfile.name) : "U"}
                  </AvatarFallback>
                </Avatar>

                <h2 className="mt-4 text-xl font-semibold" data-testid="text-profile-name">
                  {userProfile?.name || "User"}
                </h2>
                <p className="text-sm text-muted-foreground">{userProfile?.email}</p>
                <Badge variant={getRoleBadgeVariant()} className="mt-2" data-testid="badge-role">
                  {userProfile?.role || "citizen"}
                </Badge>

                <div className="mt-6 w-full space-y-3">
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <MapPin className="h-4 w-4" />
                    <span className="truncate">
                      {userProfile?.houseNo || ""}{" "}
                      {userProfile?.streetName || ""} {userProfile?.purok || ""} {userProfile?.address || ""}
                    </span>
                  </div>
                </div>
              </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <FileText className="h-5 w-5" />
                    ID Document
                  </CardTitle>
                  <CardDescription>
                    Upload a valid government-issued ID for verification purposes.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-col items-center justify-center rounded-lg border-2 border-dashed border-muted-foreground/25 p-6 transition-colors hover:border-muted-foreground/50">
                    {userProfile?.idDocumentURL ? (
                      <div className="space-y-4 text-center">
                        <div className="flex items-center justify-center gap-2 text-emerald-600">
                          <FileText className="h-8 w-8" />
                          <span className="font-medium">ID Document Uploaded</span>
                        </div>
                        <Button
                          variant="outline"
                          onClick={() => idInputRef.current?.click()}
                          disabled={uploadingId}
                          data-testid="button-replace-id"
                        >
                          {uploadingId ? (
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          ) : (
                            <Upload className="mr-2 h-4 w-4" />
                          )}
                          Replace Document
                        </Button>
                      </div>
                    ) : (
                      <div className="space-y-4 text-center">
                        <Upload className="mx-auto h-12 w-12 text-muted-foreground/50" />
                        <div>
                          <p className="font-medium">Upload your ID document</p>
                          <p className="text-sm text-muted-foreground">
                            Supported formats: JPG, PNG, PDF (max 10MB)
                          </p>
                        </div>
                        <Button
                          variant="outline"
                          onClick={() => idInputRef.current?.click()}
                          disabled={uploadingId}
                          data-testid="button-upload-id"
                        >
                          {uploadingId ? (
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          ) : (
                            <Upload className="mr-2 h-4 w-4" />
                          )}
                          Choose File
                        </Button>
                      </div>
                    )}
                    <input
                      ref={idInputRef}
                      type="file"
                      accept="image/*,.pdf"
                      className="hidden"
                      onChange={handleIdUpload}
                    />
                  </div>
                </CardContent>
              </Card>

            </div>

            <Card className="md:col-span-2">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <User className="h-5 w-5" />
                  Personal Information
                </CardTitle>
                <CardDescription>
                  Update your personal details and address information.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Form {...form}>
                  <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
                    <FormItem>
                      <FormLabel>Profile Photo</FormLabel>
                      <FormControl>
                        <div className="flex items-center gap-4">
                          <Button
                            type="button"
                            variant="outline"
                            onClick={() => photoInputRef.current?.click()}
                            disabled={uploadingPhoto}
                            data-testid="button-upload-photo"
                          >
                            {uploadingPhoto ? (
                              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            ) : (
                              <Camera className="mr-2 h-4 w-4" />
                            )}
                            {form.watch("photoURL") ? "Change Photo" : "Upload Photo"}
                          </Button>
                          {form.watch("photoURL") && (
                            <span className="text-sm text-muted-foreground">Photo selected</span>
                          )}
                          <input
                            ref={photoInputRef}
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={handlePhotoUpload}
                          />
                        </div>
                      </FormControl>
                      <p className="text-sm text-muted-foreground">
                        Upload a profile photo (max 1MB). This will be shown on your clearance.
                      </p>
                    </FormItem>

                    <FormField
                      control={form.control}
                      name="name"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Full Name (for display)</FormLabel>
                          <FormControl>
                            <Input placeholder="Enter your full name" {...field} data-testid="input-name" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <div className="grid gap-4 sm:grid-cols-3">
                      <FormField
                        control={form.control}
                        name="lastName"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Last Name</FormLabel>
                            <FormControl>
                              <Input placeholder="Last name" {...field} data-testid="input-lastname" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="firstName"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>First Name</FormLabel>
                            <FormControl>
                              <Input placeholder="First name" {...field} data-testid="input-firstname" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="middleName"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Middle Name</FormLabel>
                            <FormControl>
                              <Input placeholder="Middle name" {...field} data-testid="input-middlename" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>

                    <FormField
                      control={form.control}
                      name="address"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Barangay</FormLabel>
                          <FormControl>
                            <Input
                              {...field}
                              placeholder="Enter your barangay"
                              data-testid="input-address"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <div className="grid gap-4 sm:grid-cols-3">
                      <FormField
                        control={form.control}
                        name="purok"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Purok</FormLabel>
                            <FormControl>
                              <Input
                                {...field}
                                placeholder="Purok number"
                                data-testid="input-purok"
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="houseNo"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>House No.</FormLabel>
                            <FormControl>
                              <Input
                                {...field}
                                placeholder="House number"
                                data-testid="input-house-no"
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="streetName"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Street Name</FormLabel>
                            <FormControl>
                              <Input
                                {...field}
                                placeholder="Street name"
                                data-testid="input-street-name"
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>

                    {/* Personal Data Section */}
                    <div className="pt-4 border-t">
                      <h3 className="text-sm font-medium mb-4">Personal Data</h3>
                      <div className="grid gap-4 sm:grid-cols-2">
                        <FormField
                          control={form.control}
                          name="sex"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Sex</FormLabel>
                              <FormControl>
                                <select
                                  {...field}
                                  className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                                  data-testid="select-sex"
                                >
                                  <option value="">Select sex</option>
                                  <option value="Male">Male</option>
                                  <option value="Female">Female</option>
                                </select>
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        <FormField
                          control={form.control}
                          name="civilStatus"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Civil Status</FormLabel>
                              <FormControl>
                                <select
                                  {...field}
                                  className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                                  data-testid="select-civil-status"
                                >
                                  <option value="">Select civil status</option>
                                  <option value="Single">Single</option>
                                  <option value="Married">Married</option>
                                  <option value="Widowed">Widowed</option>
                                  <option value="Separated">Separated</option>
                                  <option value="Divorced">Divorced</option>
                                </select>
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        <FormField
                          control={form.control}
                          name="dateOfBirth"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Date of Birth</FormLabel>
                              <FormControl>
                                <Input
                                  {...field}
                                  type="date"
                                  data-testid="input-date-of-birth"
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        <FormField
                          control={form.control}
                          name="religion"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Religion</FormLabel>
                              <FormControl>
                                <Input
                                  {...field}
                                  placeholder="Enter your religion"
                                  data-testid="input-religion"
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        <FormField
                          control={form.control}
                          name="citizenship"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Citizenship</FormLabel>
                              <FormControl>
                                <Input
                                  {...field}
                                  placeholder="Enter your citizenship"
                                  data-testid="input-citizenship"
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>
                    </div>

                    <FormField
                      control={form.control}
                      name="barangayId"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Barangay ID (Optional)</FormLabel>
                          <FormControl>
                            <Input
                              {...field}
                              placeholder="Enter your barangay ID if you have one"
                              data-testid="input-barangay-id"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <Button type="submit" disabled={isLoading} data-testid="button-save-profile">
                      {isLoading ? (
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      ) : (
                        <Save className="mr-2 h-4 w-4" />
                      )}
                      Save Changes
                    </Button>
                  </form>
                </Form>
              </CardContent>
            </Card>
          </div>

          {userProfile?.role === "admin" && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <User className="h-5 w-5" />
                  Barangay Officials
                </CardTitle>
                <CardDescription>
                  Configure the names of barangay officials that will appear on clearance documents.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Form {...officialsForm}>
                  <form onSubmit={officialsForm.handleSubmit(handleOfficialsSubmit)} className="space-y-4">
                    <FormField
                      control={officialsForm.control}
                      name="clerkName"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Barangay Clerk</FormLabel>
                          <FormControl>
                            <Input
                              {...field}
                              placeholder="Enter clerk's full name"
                              data-testid="input-clerk-name"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={officialsForm.control}
                      name="kagawadName"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Barangay Kagawad</FormLabel>
                          <FormControl>
                            <Input
                              {...field}
                              placeholder="Enter kagawad's full name"
                              data-testid="input-kagawad-name"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={officialsForm.control}
                      name="secretaryName"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Barangay Secretary</FormLabel>
                          <FormControl>
                            <Input
                              {...field}
                              placeholder="Enter secretary's full name"
                              data-testid="input-secretary-name"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={officialsForm.control}
                      name="punongBarangay"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Punong Barangay</FormLabel>
                          <FormControl>
                            <Input
                              {...field}
                              placeholder="Enter punong barangay's full name"
                              data-testid="input-punong-barangay-name"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <Button type="submit" disabled={isLoadingOfficials} data-testid="button-save-officials">
                      {isLoadingOfficials ? (
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      ) : (
                        <Save className="mr-2 h-4 w-4" />
                      )}
                      Save Officials
                    </Button>
                  </form>
                </Form>
              </CardContent>
            </Card>
          )}
        </motion.div>
      </div>
    </DashboardLayout>
  );
}