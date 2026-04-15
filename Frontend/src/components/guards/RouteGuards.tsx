import React, { useEffect } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useMe } from "@/hooks/useAuth";
import { NeonMatrixLoader } from "@/components/ui/neon-matrix-loader";
import type { UserRole } from "@/types";

interface ProtectedRouteProps {
  children: React.ReactNode;
}

function getRoleHome(role: UserRole) {
  if (role === "ADMIN") return "/admin/dashboard";
  if (role === "SUPERVISOR") return "/supervisor/dashboard";
  if (role === "TECHNICIAN") return "/technician/dashboard";
  return "/student/my-incidents";
}

export function ProtectedRoute({ children }: ProtectedRouteProps) {
  const { data: user, isLoading, error } = useMe();
  const location = useLocation();

  useEffect(() => {
    if (error) {
      localStorage.removeItem("token");
    }
  }, [error]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <NeonMatrixLoader size="lg" text="Checking authentication..." />
      </div>
    );
  }

  if (error || !user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (user.role !== "STUDENT") {
    return <Navigate to={getRoleHome(user.role)} replace />;
  }

  return <>{children}</>;
}

interface StaffRouteProps {
  children: React.ReactNode;
}

export function StaffRoute({ children }: StaffRouteProps) {
  const { data: user, isLoading, error } = useMe();
  const location = useLocation();

  useEffect(() => {
    if (error) {
      localStorage.removeItem("token");
    }
  }, [error]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <NeonMatrixLoader size="lg" text="Checking permissions..." />
      </div>
    );
  }

  if (error || !user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  const isStaffUser =
    user.role === "ADMIN" ||
    user.role === "SUPERVISOR" ||
    user.role === "TECHNICIAN";

  if (!isStaffUser) {
    return <Navigate to="/student/my-incidents" replace />;
  }

  return <>{children}</>;
}

interface AdminOnlyRouteProps {
  children: React.ReactNode;
}

export function AdminOnlyRoute({ children }: AdminOnlyRouteProps) {
  const { data: user, isLoading, error } = useMe();
  const location = useLocation();

  useEffect(() => {
    if (error) {
      localStorage.removeItem("token");
    }
  }, [error]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <NeonMatrixLoader size="lg" text="Checking permissions..." />
      </div>
    );
  }

  if (error || !user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (user.role !== "ADMIN") {
    return <Navigate to={getRoleHome(user.role)} replace />;
  }

  return <>{children}</>;
}

interface SupervisorOnlyRouteProps {
  children: React.ReactNode;
}

export function SupervisorOnlyRoute({ children }: SupervisorOnlyRouteProps) {
  const { data: user, isLoading, error } = useMe();
  const location = useLocation();

  useEffect(() => {
    if (error) {
      localStorage.removeItem("token");
    }
  }, [error]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <NeonMatrixLoader size="lg" text="Checking permissions..." />
      </div>
    );
  }

  if (error || !user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (user.role !== "SUPERVISOR") {
    return <Navigate to={getRoleHome(user.role)} replace />;
  }

  return <>{children}</>;
}

interface TechnicianOnlyRouteProps {
  children: React.ReactNode;
}

export function TechnicianOnlyRoute({ children }: TechnicianOnlyRouteProps) {
  const { data: user, isLoading, error } = useMe();
  const location = useLocation();

  useEffect(() => {
    if (error) {
      localStorage.removeItem("token");
    }
  }, [error]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <NeonMatrixLoader size="lg" text="Checking permissions..." />
      </div>
    );
  }

  if (error || !user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (user.role !== "TECHNICIAN") {
    return <Navigate to={getRoleHome(user.role)} replace />;
  }

  return <>{children}</>;
}
