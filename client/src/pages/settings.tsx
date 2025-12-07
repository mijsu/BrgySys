
import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { motion } from "framer-motion";
import { Settings, Loader2, Save } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { DashboardLayout } from "@/components/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import { getBarangaySettings, updateBarangaySettings } from "@/lib/firestore";
import type { BarangaySettings } from "@/lib/types";

const settingsSchema = z.object({
  clerkName: z.string().min(2, "Clerk name is required"),
  kagawadName: z.string().min(2, "Kagawad name is required"),
  secretaryName: z.string().min(2, "Secretary name is required"),
  punongBarangay: z.string().min(2, "Punong Barangay name is required"),
});

type SettingsFormData = z.infer<typeof settingsSchema>;

export default function SettingsPage() {
  const { user, userProfile } = useAuth();
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const form = useForm<SettingsFormData>({
    resolver: zodResolver(settingsSchema),
    defaultValues: {
      clerkName: "",
      kagawadName: "",
      secretaryName: "",
      punongBarangay: "",
    },
  });

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const settings = await getBarangaySettings();
        if (settings) {
          form.reset({
            clerkName: settings.clerkName,
            kagawadName: settings.kagawadName,
            secretaryName: settings.secretaryName,
            punongBarangay: settings.punongBarangay,
          });
        }
      } catch (error) {
        console.error("Error fetching settings:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchSettings();
  }, [form]);

  const handleSubmit = async (data: SettingsFormData) => {
    if (!user) return;

    setSaving(true);
    try {
      await updateBarangaySettings(data, user.uid);
      
      toast({
        title: "Settings updated",
        description: "Barangay officials information has been saved successfully.",
      });
    } catch (error: any) {
      toast({
        title: "Update failed",
        description: error.message || "Please try again later.",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  if (userProfile?.role !== "admin") {
    return (
      <DashboardLayout title="Settings">
        <div className="flex h-[calc(100vh-3.5rem)] items-center justify-center">
          <p className="text-muted-foreground">Access denied. Admin privileges required.</p>
        </div>
      </DashboardLayout>
    );
  }

  if (loading) {
    return (
      <DashboardLayout title="Settings">
        <div className="flex h-[calc(100vh-3.5rem)] items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout title="Barangay Settings">
      <div className="p-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mx-auto max-w-2xl"
        >
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Settings className="h-5 w-5" />
                Barangay Officials
              </CardTitle>
              <CardDescription>
                Configure the names of barangay officials that will appear on clearance documents.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-6">
                  <FormField
                    control={form.control}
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
                    control={form.control}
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
                    control={form.control}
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
                    control={form.control}
                    name="punongBarangay"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Punong Barangay</FormLabel>
                        <FormControl>
                          <Input
                            {...field}
                            placeholder="Enter punong barangay's full name"
                            data-testid="input-punong-barangay"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <Button
                    type="submit"
                    className="w-full"
                    disabled={saving}
                    data-testid="button-save-settings"
                  >
                    {saving ? (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    ) : (
                      <Save className="mr-2 h-4 w-4" />
                    )}
                    Save Settings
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
