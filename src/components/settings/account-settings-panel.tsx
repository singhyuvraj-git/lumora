"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Download, Trash2 } from "lucide-react";
import { apiFetch, ApiClientError } from "@/lib/api-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export function AccountSettingsPanel({ email }: { email: string }) {
  const router = useRouter();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [savingPw, setSavingPw] = useState(false);

  const [deletePassword, setDeletePassword] = useState("");
  const [deleting, setDeleting] = useState(false);

  async function handlePasswordSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSavingPw(true);
    try {
      await apiFetch("/api/account/password", {
        method: "POST",
        json: { currentPassword, newPassword },
      });
      toast.success("Password updated.");
      setCurrentPassword("");
      setNewPassword("");
    } catch (err) {
      toast.error(
        err instanceof ApiClientError ? err.message : "Could not update password."
      );
    } finally {
      setSavingPw(false);
    }
  }

  async function handleDelete(e: React.FormEvent) {
    e.preventDefault();
    if (!deletePassword) {
      toast.error("Enter your password to confirm deletion.");
      return;
    }
    setDeleting(true);
    try {
      await apiFetch("/api/account", {
        method: "DELETE",
        json: { password: deletePassword },
      });
      toast.success("Your account and learning data have been deleted.");
      router.push("/");
      router.refresh();
    } catch (err) {
      toast.error(
        err instanceof ApiClientError ? err.message : "Could not delete account."
      );
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Change password</CardTitle>
          <CardDescription>Signed in as {email}</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handlePasswordSubmit} className="space-y-4 max-w-md">
            <div className="space-y-1.5">
              <Label htmlFor="acc-curr-pw">Current password</Label>
              <Input
                id="acc-curr-pw"
                type="password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="acc-new-pw">New password</Label>
              <Input
                id="acc-new-pw"
                type="password"
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
              />
            </div>
            <Button type="submit" loading={savingPw}>
              Update password
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Export your data</CardTitle>
          <CardDescription>
            Download a JSON archive of your profile, enrolled courses, quiz
            attempts, saved study materials, and focus history.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button variant="secondary" asChild>
            <a href="/api/account/export" download>
              <Download className="h-4 w-4" />
              Download account export (JSON)
            </a>
          </Button>
        </CardContent>
      </Card>

      <Card className="border-danger/30">
        <CardHeader>
          <CardTitle className="text-danger">Delete account</CardTitle>
          <CardDescription>
            Permanently removes your account, progress, study materials, and
            conversations. This cannot be undone.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleDelete} className="space-y-4 max-w-md">
            <div className="space-y-1.5">
              <Label htmlFor="acc-del-pw">Confirm with your password</Label>
              <Input
                id="acc-del-pw"
                type="password"
                required
                value={deletePassword}
                onChange={(e) => setDeletePassword(e.target.value)}
              />
            </div>
            <Button type="submit" variant="danger" loading={deleting}>
              <Trash2 className="h-4 w-4" />
              Permanently delete my account
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
