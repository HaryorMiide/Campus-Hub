import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Link, useSearchParams } from "react-router-dom";
import {
  ArrowRight,
  Mail,
  Lock,
  Eye,
  EyeOff,
  Loader2,
  ArrowLeft,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RoleSelector, type AuthRole } from "@/components/auth/RoleSelector";
import { useLogin } from "@/hooks/useAuth";

const Login = () => {
  const login = useLogin();
  const [searchParams] = useSearchParams();
  const roleFromUrl = searchParams.get("role");

  const [selectedRole, setSelectedRole] = useState<AuthRole>(
    roleFromUrl === "staff" ? "STAFF" : "STUDENT",
  );
  const [step, setStep] = useState<"role" | "email" | "password">(
    roleFromUrl ? "email" : "role",
  );
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    if (roleFromUrl === "staff") {
      setSelectedRole("STAFF");
      setStep("email");
    } else if (roleFromUrl === "student") {
      setSelectedRole("STUDENT");
      setStep("email");
    }
  }, [roleFromUrl]);

  const handleRoleSubmit = () => {
    setStep("email");
  };

  const handleEmailSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (email.includes("@")) {
      setStep("password");
    }
  };

  const handlePasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    login.mutate({
      email,
      password,
      portal: selectedRole,
    });
  };

  if (login.isPending) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <p className="text-muted-foreground">Signing you in...</p>
        </div>
      </div>
    );
  }

  const isStaff = selectedRole === "STAFF";

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-background px-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative w-full max-w-md"
      >
        <div className="mb-4">
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to portal selection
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
              {step === "role"
                ? "Welcome Back"
                : `Sign in as ${isStaff ? "Staff" : "Student"}`}
            </h1>
            <p className="text-muted-foreground mt-2 text-sm">
              {step === "role"
                ? "Select your role to continue"
                : "Campus Incident Dashboard"}
            </p>
          </div>

          <AnimatePresence>
            {login.error && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm"
              >
                {login.error.message}
              </motion.div>
            )}
          </AnimatePresence>

          <AnimatePresence mode="wait">
            {step === "role" ? (
              <motion.div
                key="role-step"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                className="space-y-6"
              >
                <RoleSelector
                  selectedRole={selectedRole}
                  onRoleChange={setSelectedRole}
                />

                <Button
                  onClick={handleRoleSubmit}
                  className="w-full h-11 bg-primary hover:bg-primary/90 text-white"
                >
                  Continue as {isStaff ? "Staff" : "Student"}
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </motion.div>
            ) : step === "email" ? (
              <motion.form
                key="email-step"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                onSubmit={handleEmailSubmit}
                className="space-y-6"
              >
                <button
                  type="button"
                  onClick={() => setStep("role")}
                  className="text-sm text-muted-foreground hover:text-foreground transition-colors"
                >
                  ← Change role
                </button>

                <div className="space-y-2">
                  <Label htmlFor="email">Email address</Label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="email"
                      type="email"
                      placeholder={
                        isStaff
                          ? "staff@schoolname.ac.uk"
                          : "studentnumber@students.schoolname.ac.uk"
                      }
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="pl-10 h-11"
                      autoFocus
                      required
                    />
                  </div>
                </div>

                <Button
                  type="submit"
                  className="w-full h-11 bg-primary hover:bg-primary/90 text-white"
                  disabled={!email.includes("@")}
                >
                  Continue
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </motion.form>
            ) : (
              <motion.form
                key="password-step"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                onSubmit={handlePasswordSubmit}
                className="space-y-6"
              >
                <div className="flex items-center justify-between p-3 rounded-lg bg-gray-50 border border-border">
                  <div className="flex items-center gap-2">
                    <Mail className="h-4 w-4 text-muted-foreground" />
                    <span className="text-sm text-foreground">{email}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setStep("email")}
                    className="text-xs text-primary hover:underline"
                  >
                    Change
                  </button>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="password">Password</Label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      placeholder="Enter your password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="pl-10 pr-10 h-11"
                      autoFocus
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>

                <Button
                  type="submit"
                  className="w-full h-11 bg-primary hover:bg-primary/90 text-white"
                  disabled={login.isPending || password.length < 1}
                >
                  {isStaff ? "Sign In as Staff" : "Sign In as Student"}
                </Button>
              </motion.form>
            )}
          </AnimatePresence>

          {selectedRole === "STUDENT" && (
            <div className="mt-6 text-center">
              <p className="text-sm text-muted-foreground">
                Don't have an account?{" "}
                <Link
                  to="/register"
                  className="text-primary hover:underline font-medium"
                >
                  Register here
                </Link>
              </p>
            </div>
          )}

          {selectedRole === "STAFF" && step !== "role" && (
            <div className="mt-6 text-center">
              <p className="text-xs text-muted-foreground">
                Staff accounts are provisioned by administration
              </p>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
};

export default Login;
