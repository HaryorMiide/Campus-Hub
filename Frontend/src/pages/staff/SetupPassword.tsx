import React, { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Link, useSearchParams } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  Mail,
  CheckCircle2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useSetStaffPassword, useVerifyStaffAccessCode } from "@/hooks/useAuth";

const SetupPassword = () => {
  const verifyAccessCode = useVerifyStaffAccessCode();
  const setStaffPassword = useSetStaffPassword();
  const [searchParams] = useSearchParams();

  const tokenFromUrl = searchParams.get("token") || "";

  const [step, setStep] = useState<"verify" | "password">(
    tokenFromUrl ? "password" : "verify",
  );
  const [email, setEmail] = useState("");
  const [accessCode, setAccessCode] = useState("");
  const [onboardingToken, setOnboardingToken] = useState(tokenFromUrl);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    if (tokenFromUrl) {
      setOnboardingToken(tokenFromUrl);
      setStep("password");
    }
  }, [tokenFromUrl]);

  const currentError =
    verifyAccessCode.error?.message || setStaffPassword.error?.message;

  const handleVerifySubmit = (e: React.FormEvent) => {
    e.preventDefault();

    verifyAccessCode.mutate(
      {
        email: email.trim(),
        accessCode: accessCode.trim(),
      },
      {
        onSuccess: (result) => {
          setOnboardingToken(result.onboardingToken);
          setStep("password");
        },
      },
    );
  };

  const handleSetPasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (password !== confirmPassword) {
      return;
    }

    setStaffPassword.mutate({
      onboardingToken,
      password,
    });
  };

  const handleUseManualSetup = () => {
    setOnboardingToken("");
    setStep("verify");
  };

  const passwordMismatch =
    confirmPassword.length > 0 && password !== confirmPassword;

  const isBusy = verifyAccessCode.isPending || setStaffPassword.isPending;
  const cameFromEmailButton = Boolean(tokenFromUrl);

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-background px-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative w-full max-w-md"
      >
        <div className="mb-4">
          <Link
            to="/login?role=staff"
            className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to staff login
          </Link>
        </div>

        <div className="bg-card rounded-xl border border-border p-8 shadow-sm">
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-14 h-14 rounded-xl bg-primary mb-4">
              <span className="text-2xl text-primary-foreground font-bold">
                U
              </span>
            </div>

            <h1 className="text-2xl font-bold text-foreground">
              {step === "verify"
                ? "First-Time Staff Setup"
                : "Set Your Password"}
            </h1>

            <p className="text-muted-foreground mt-2 text-sm">
              {step === "verify"
                ? "Verify your staff account with your email and access code"
                : cameFromEmailButton
                  ? "You opened your setup link from email. Create your password below."
                  : "Create your password to complete account setup"}
            </p>
          </div>

          {cameFromEmailButton && step === "password" && (
            <div className="mb-4 rounded-lg border border-green-200 bg-green-50 p-3">
              <div className="flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 text-green-600 mt-0.5" />
                <div>
                  <p className="text-sm font-medium text-green-800">
                    Setup link verified
                  </p>
                  <p className="text-xs text-green-700 mt-1">
                    You can continue by setting your password now. If you
                    prefer, you can still use the manual setup option with your
                    access code.
                  </p>
                </div>
              </div>
            </div>
          )}

          <AnimatePresence>
            {currentError && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm"
              >
                {currentError}
              </motion.div>
            )}
          </AnimatePresence>

          <AnimatePresence mode="wait">
            {step === "verify" ? (
              <motion.form
                key="verify-step"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                onSubmit={handleVerifySubmit}
                className="space-y-6"
              >
                <div className="space-y-2">
                  <Label htmlFor="email">Staff email</Label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="email"
                      type="email"
                      placeholder="staff@schoolname.ac.uk"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="pl-10 h-11"
                      autoFocus
                      required
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="accessCode">Access code</Label>
                  <div className="relative">
                    <KeyRound className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="accessCode"
                      type="text"
                      placeholder="Enter your temporary access code"
                      value={accessCode}
                      onChange={(e) => setAccessCode(e.target.value)}
                      className="pl-10 h-11"
                      required
                    />
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Use this if you are setting up manually from the code in
                    your email.
                  </p>
                </div>

                <Button
                  type="submit"
                  className="w-full h-11 bg-primary hover:bg-primary/90 text-white"
                  disabled={
                    isBusy ||
                    !email.includes("@") ||
                    accessCode.trim().length < 1
                  }
                >
                  {verifyAccessCode.isPending ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Verifying...
                    </>
                  ) : (
                    <>
                      Continue
                      <ArrowRight className="ml-2 h-4 w-4" />
                    </>
                  )}
                </Button>
              </motion.form>
            ) : (
              <motion.form
                key="password-step"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                onSubmit={handleSetPasswordSubmit}
                className="space-y-6"
              >
                {email ? (
                  <div className="flex items-center justify-between p-3 rounded-lg bg-gray-50 border border-border">
                    <div className="flex items-center gap-2 min-w-0">
                      <Mail className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                      <span className="text-sm text-foreground truncate">
                        {email}
                      </span>
                    </div>
                    {!cameFromEmailButton && (
                      <button
                        type="button"
                        onClick={() => setStep("verify")}
                        className="text-xs text-primary hover:underline"
                      >
                        Change
                      </button>
                    )}
                  </div>
                ) : cameFromEmailButton ? (
                  <div className="rounded-lg border border-blue-200 bg-blue-50 p-3">
                    <p className="text-sm text-blue-800">
                      You are using the email setup link.
                    </p>
                    <button
                      type="button"
                      onClick={handleUseManualSetup}
                      className="mt-2 text-xs text-primary hover:underline"
                    >
                      Use access code manually instead
                    </button>
                  </div>
                ) : null}

                <div className="space-y-2">
                  <Label htmlFor="password">New password</Label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      placeholder="Create a password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="pl-10 pr-10 h-11"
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
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="confirmPassword"
                      type={showPassword ? "text" : "password"}
                      placeholder="Re-enter your password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className="pl-10 h-11"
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
                  className="w-full h-11 bg-primary hover:bg-primary/90 text-white"
                  disabled={
                    isBusy ||
                    !onboardingToken ||
                    password.length < 8 ||
                    confirmPassword.length < 8 ||
                    passwordMismatch
                  }
                >
                  {setStaffPassword.isPending ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Setting password...
                    </>
                  ) : (
                    "Complete Setup"
                  )}
                </Button>

                {cameFromEmailButton && (
                  <div className="text-center">
                    <button
                      type="button"
                      onClick={handleUseManualSetup}
                      className="text-xs text-muted-foreground hover:text-foreground underline-offset-2 hover:underline"
                    >
                      Prefer to use your access code manually?
                    </button>
                  </div>
                )}
              </motion.form>
            )}
          </AnimatePresence>
        </div>
      </motion.div>
    </div>
  );
};

export default SetupPassword;
