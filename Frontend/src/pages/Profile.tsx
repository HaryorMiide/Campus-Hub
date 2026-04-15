import React, { useEffect, useState } from "react";
import { format } from "date-fns";
import {
  Loader2,
  Pencil,
  Save,
  User,
  Mail,
  Shield,
  Building2,
} from "lucide-react";
import { toast } from "sonner";
import { useMe, useUpdateMe } from "@/hooks/useAuth";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";

export default function ProfilePage() {
  const { data: user, isLoading } = useMe();
  const { mutateAsync: updateMe, isPending } = useUpdateMe();

  const [isEditing, setIsEditing] = useState(false);
  const [fullName, setFullName] = useState("");

  useEffect(() => {
    if (user?.fullName) {
      setFullName(user.fullName);
    }
  }, [user]);

  const handleSave = async () => {
    if (!fullName.trim()) {
      toast.error("Full name is required");
      return;
    }

    try {
      await updateMe({ fullName: fullName.trim() });
      toast.success("Profile updated successfully");
      setIsEditing(false);
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : "Failed to update profile";
      toast.error(message);
    }
  };

  if (isLoading) {
    return (
      <div className="flex h-96 items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <p className="text-sm text-muted-foreground">Loading profile...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <Card>
        <CardContent className="p-8 text-center text-muted-foreground">
          Failed to load profile
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Profile</h1>
        <p className="text-muted-foreground">Manage your account details</p>
      </div>

      <Card className="border-border bg-white">
        <CardHeader className="flex flex-row items-center justify-between space-y-0">
          <div>
            <CardTitle>Personal Information</CardTitle>
            <CardDescription>
              Your account details and role information
            </CardDescription>
          </div>

          {!isEditing ? (
            <Button variant="outline" onClick={() => setIsEditing(true)}>
              <Pencil className="mr-2 h-4 w-4" />
              Edit
            </Button>
          ) : (
            <div className="flex gap-2">
              <Button
                variant="outline"
                onClick={() => {
                  setFullName(user.fullName || "");
                  setIsEditing(false);
                }}
                disabled={isPending}
              >
                Cancel
              </Button>
              <Button onClick={handleSave} disabled={isPending}>
                {isPending ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Save className="mr-2 h-4 w-4" />
                    Save
                  </>
                )}
              </Button>
            </div>
          )}
        </CardHeader>

        <CardContent className="grid gap-6 md:grid-cols-2">
          <div className="space-y-2">
            <Label className="flex items-center gap-2">
              <User className="h-4 w-4" />
              Full Name
            </Label>
            {isEditing ? (
              <Input
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Enter full name"
              />
            ) : (
              <div className="rounded-md border border-border bg-muted/30 px-3 py-2 text-sm">
                {user.fullName || "—"}
              </div>
            )}
          </div>

          <div className="space-y-2">
            <Label className="flex items-center gap-2">
              <Mail className="h-4 w-4" />
              Email
            </Label>
            <div className="rounded-md border border-border bg-muted/30 px-3 py-2 text-sm">
              {user.email}
            </div>
          </div>

          <div className="space-y-2">
            <Label className="flex items-center gap-2">
              <Shield className="h-4 w-4" />
              Role
            </Label>
            <div className="rounded-md border border-border bg-muted/30 px-3 py-2 text-sm">
              {user.role}
            </div>
          </div>

          <div className="space-y-2">
            <Label className="flex items-center gap-2">
              <Building2 className="h-4 w-4" />
              Department
            </Label>
            <div className="rounded-md border border-border bg-muted/30 px-3 py-2 text-sm">
              {user.department?.name || "No department"}
            </div>
          </div>

          <div className="space-y-2">
            <Label>Status</Label>
            <div>
              <Badge
                variant="outline"
                className={
                  user.isActive === false
                    ? "border-red-200 bg-red-50 text-red-700"
                    : "border-green-200 bg-green-50 text-green-700"
                }
              >
                {user.isActive === false ? "Inactive" : "Active"}
              </Badge>
            </div>
          </div>

          <div className="space-y-2">
            <Label>Joined</Label>
            <div className="rounded-md border border-border bg-muted/30 px-3 py-2 text-sm">
              {user.createdAt
                ? format(new Date(user.createdAt), "MMM d, yyyy")
                : "—"}
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
