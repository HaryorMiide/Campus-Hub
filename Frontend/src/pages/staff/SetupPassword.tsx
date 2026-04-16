import React, { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { Link, useSearchParams } from "react-router-dom";
import {
  ArrowLeft,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  Mail,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useSetStaffPassword, useVerifyStaffAccessCode } from "@/hooks/useAuth";

type SetupMode = "manual" | "email-link";

type FeedbackState =
  | { type: "success"; message: string }
  | { type: "error"; message: string }
  | null;

const SetupPassword = () => {
  const verifyAccessCode = useVerifyStaffAccessCode();
  const setStaffPassword = useSetStaffPassword();
  const [searchParams] = useSearchParams();

  const tokenFromUrl = (searchParams.get("token") || "").trim();
  const emailFromUrl = (searchParams.get("email") || "").trim();

  const [mode, setMode] = useState<SetupMode>(
    tokenFromUrl ? "email-link" : "manual",
  );

  const [email, setEmail] = useState(emailFromUrl);
  const [accessCode, setAccessCode] = useState("");
  const [onboardingToken, setOnboardingToken] = useState("");
  const [verifiedEmail, setVerifiedEmail] = useState("");
  const [verifiedName, setVerifiedName] = useState("");
  const [isVerified, setIsVerified] = useState(false);

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [feedback, setFeedback] = useState<FeedbackState>(null);

  const isBusy = verifyAccessCode.isPending || setStaffPassword.isPending;

  const passwordMismatch =
    confirmPassword.length > 0 && password !== confirmPassword;

  const canVerifyManual =
    mode === "manual" &&
    !verifyAccessCode.isPending &&
    email.trim().includes("@") &&
    accessCode.trim().length > 0;

  const canSubmitPassword =
    isVerified &&
    !!onboardingToken &&
    password.length >= 8 &&
    confirmPassword.length >= 8 &&
    !passwordMismatch &&
    !setStaffPassword.isPending;

  const heading = useMemo(() => {
    return mode === "email-link"
      ? "Set Your Password"
      : isVerified
        ? "Set Your Password"
        : "First-Time Staff Setup";
  }, [mode, isVerified]);

  const subheading = useMemo(() => {
    if (mode === "email-link") {
      return "Your setup link has been verified. Create your password below.";
    }

    if (isVerified) {
      return "Create your password to complete account setup.";
    }

    return "Verify your staff account with your email and access code.";
  }, [mode, isVerified]);

  useEffect(() => {
    let ignore = false;

    const verifyLink = async () => {
      if (!tokenFromUrl) return;

      try {
        setMode("email-link");
        setFeedback(null);
        setIsVerified(false);
        setOnboardingToken("");
        setVerifiedEmail("");
        setVerifiedName("");

        const result = await verifyAccessCode.mutateAsync({
          token: tokenFromUrl,
        });

        if (ignore) return;

        setIsVerified(true);
        setOnboardingToken(result.onboardingToken);
        setVerifiedEmail(result.user.email || emailFromUrl);
        setVerifiedName(result.user.fullName || "");
        setEmail(result.user.email || emailFromUrl);
        setAccessCode("");
        setFeedback({
          type: "success",
          message: "Setup link verified. You can now set your password.",
        });
      } catch (error) {
        if (ignore) return;

        const message =
          error instanceof Error
            ? error.message
            : "Failed to verify setup link";

        setMode("manual");
        setIsVerified(false);
        setOnboardingToken("");
        setVerifiedEmail("");
        setVerifiedName("");
        setFeedback({
          type: "error",
          message,
        });
      }
    };

    verifyLink();

    return () => {
      ignore = true;
    };
  }, [tokenFromUrl, emailFromUrl]);

  const handleVerifySubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (mode !== "manual") return;

    try {
      setFeedback(null);
      setIsVerified(false);
      setOnboardingToken("");
      setVerifiedEmail("");
      setVerifiedName("");

      const result = await verifyAccessCode.mutateAsync({
        email: email.trim(),
        accessCode: accessCode.trim(),
      });

      setIsVerified(true);
      setOnboardingToken(result.onboardingToken);
      setVerifiedEmail(result.user.email || email.trim());
      setVerifiedName(result.user.fullName || "");
      setEmail(result.user.email || email.trim());

      setFeedback({
        type: "success",
        message: "Access code verified. You can now set your password.",
      });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Failed to verify access code";

      setIsVerified(false);
      setOnboardingToken("");
      setVerifiedEmail("");
      setVerifiedName("");
      setFeedback({
        type: "error",
        message,
      });
    }
  };

  const handleSetPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!isVerified || !onboardingToken) {
      setFeedback({
        type: "error",
        message:
          mode === "email-link"
            ? "Your setup link has not been verified."
            : "Please verify your access code first.",
      });
      return;
    }

    if (password.length < 8) {
      setFeedback({
        type: "error",
        message: "Password must be at least 8 characters long.",
      });
      return;
    }

    if (passwordMismatch) {
      setFeedback({
        type: "error",
        message: "Passwords do not match.",
      });
      return;
    }

    try {
      setFeedback(null);

      await setStaffPassword.mutateAsync({
        onboardingToken,
        password,
      });

      setFeedback({
        type: "success",
        message: "Password set successfully. Redirecting...",
      });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Failed to set password";

      setFeedback({
        type: "error",
        message,
      });
    }
  };

  return (
    <div className="flex min-h-screen w-full items-center justify-center bg-background px-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative w-full max-w-md"
      >
        <div className="mb-4">
          <Link
            to="/login?role=staff"
            className="inline-flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to staff login
          </Link>
        </div>

        <div className="rounded-xl border border-border bg-card p-8 shadow-sm">
          <div className="mb-8 text-center">
            <div className="mb-4 inline-flex h-14 w-14 items-center justify-center rounded-xl bg-primary">
              <span className="text-2xl font-bold text-primary-foreground">
                U
              </span>
            </div>

            <h1 className="text-2xl font-bold text-foreground">{heading}</h1>

            <p className="mt-2 text-sm text-muted-foreground">{subheading}</p>
          </div>

          {feedback && (
            <div
              className={
                feedback.type === "success"
                  ? "mb-4 rounded-lg border border-green-200 bg-green-50 p-3"
                  : "mb-4 rounded-lg border border-red-200 bg-red-50 p-3"
              }
            >
              <div className="flex items-start gap-2">
                {feedback.type === "success" ? (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 text-green-600" />
                ) : (
                  <AlertCircle className="mt-0.5 h-4 w-4 text-red-600" />
                )}

                <p
                  className={
                    feedback.type === "success"
                      ? "text-sm text-green-800"
                      : "text-sm text-red-700"
                  }
                >
                  {feedback.message}
                </p>
              </div>
            </div>
          )}

          {(isVerified || mode === "email-link") &&
            (verifiedEmail || verifiedName) && (
              <div className="mb-4 rounded-lg border border-border bg-muted/40 p-3">
                <p className="text-sm font-medium text-foreground">
                  {verifiedName || "Verified account"}
                </p>
                <p className="text-sm text-muted-foreground">
                  {verifiedEmail || email}
                </p>
              </div>
            )}

          {mode === "manual" && !isVerified ? (
            <form onSubmit={handleVerifySubmit} className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="email">Staff email</Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="email"
                    type="email"
                    placeholder="staff@schoolname.ac.uk"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="h-11 pl-10"
                    autoFocus
                    required
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="accessCode">Access code</Label>
                <div className="relative">
                  <KeyRound className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="accessCode"
                    type="text"
                    placeholder="Enter your temporary access code"
                    value={accessCode}
                    onChange={(e) => setAccessCode(e.target.value)}
                    className="h-11 pl-10"
                    required
                  />
                </div>
                <p className="text-xs text-muted-foreground">
                  Use this if you are setting up manually from the code in your
                  email.
                </p>
              </div>

              <Button
                type="submit"
                className="h-11 w-full bg-primary text-white hover:bg-primary/90"
                disabled={!canVerifyManual || isBusy}
              >
                {verifyAccessCode.isPending ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Verifying...
                  </>
                ) : (
                  "Continue"
                )}
              </Button>
            </form>
          ) : (
            <form onSubmit={handleSetPasswordSubmit} className="space-y-6">
              {(verifiedEmail || email) && (
                <div className="flex items-center gap-2 rounded-lg border border-border bg-gray-50 p-3">
                  <Mail className="h-4 w-4 flex-shrink-0 text-muted-foreground" />
                  <span className="truncate text-sm text-foreground">
                    {verifiedEmail || email}
                  </span>
                </div>
              )}

              <div className="space-y-2">
                <Label htmlFor="password">New password</Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    placeholder="Create a password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="h-11 pl-10 pr-10"
                    autoFocus
                    required
                    minLength={8}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
                <p className="text-xs text-muted-foreground">
                  Password must be at least 8 characters long.
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="confirmPassword">Confirm password</Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="confirmPassword"
                    type={showPassword ? "text" : "password"}
                    placeholder="Re-enter your password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="h-11 pl-10"
                    required
                  />
                </div>

                {passwordMismatch && (
                  <p className="text-xs text-red-600">
                    Passwords do not match.
                  </p>
                )}
              </div>

              <Button
                type="submit"
                className="h-11 w-full bg-primary text-white hover:bg-primary/90"
                disabled={!canSubmitPassword || isBusy}
              >
                {setStaffPassword.isPending ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Setting password...
                  </>
                ) : (
                  "Complete Setup"
                )}
              </Button>
            </form>
          )}
        </div>
      </motion.div>
    </div>
  );
};

export default SetupPassword;
