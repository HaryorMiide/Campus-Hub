import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { api } from "@/lib/api";
import type { User, LoginRequest, RegisterRequest } from "@/types";

function extractAuthPayload(payload: any): { user: User; token?: string } {
  const directUser = payload?.user;
  const directToken = payload?.token;

  const data1 = payload?.data;
  const data1User = data1?.user;
  const data1Token = data1?.token;

  const data2 = payload?.data?.data;
  const data2User = data2?.user;
  const data2Token = data2?.token;

  const user = directUser || data1User || data2User;
  const token = directToken || data1Token || data2Token;

  if (!user) {
    throw new Error("Invalid auth response from server");
  }

  return { user, token };
}

function extractOnboardingPayload(payload: any): {
  onboardingToken: string;
  user: User;
} {
  const data = payload?.data ?? payload;
  const onboardingToken = data?.onboardingToken;
  const user = data?.user;

  if (!onboardingToken || !user) {
    throw new Error("Invalid onboarding response from server");
  }

  return { onboardingToken, user };
}

export function useMe() {
  return useQuery<User>({
    queryKey: ["me"],
    queryFn: async () => {
      const token = localStorage.getItem("token");

      if (!token) {
        throw new Error("Not authenticated");
      }

      const payload = await api.get<any>("/auth/me");
      const { user } = extractAuthPayload(payload);
      return user;
    },
    retry: false,
    staleTime: 5 * 60 * 1000,
  });
}

export function useUpdateMe() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: { fullName: string }) => {
      const payload = await api.patch<any>("/users/me", data);
      const user =
        payload?.user ?? payload?.data?.user ?? payload?.data ?? payload;

      if (!user) {
        throw new Error("Invalid profile update response");
      }

      return user as User;
    },
    onSuccess: (user) => {
      queryClient.setQueryData(["me"], user);
    },
  });
}

export function useChangePassword() {
  return useMutation({
    mutationFn: async (data: {
      currentPassword: string;
      newPassword: string;
    }) => {
      return api.patch<any>("/users/me/password", data);
    },
  });
}

export function useLogin() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  return useMutation({
    mutationFn: async (data: LoginRequest) => {
      const payload = await api.post<any>("/auth/login", data);
      const { user, token } = extractAuthPayload(payload);

      if (token) {
        localStorage.setItem("token", token);
      }

      return user;
    },
    onSuccess: (user) => {
      queryClient.setQueryData(["me"], user);

      if (user.role === "ADMIN") {
        navigate("/admin/dashboard");
      } else if (user.role === "SUPERVISOR") {
        navigate("/supervisor/dashboard");
      } else if (user.role === "TECHNICIAN") {
        navigate("/technician/dashboard");
      } else {
        navigate("/student/my-incidents");
      }
    },
  });
}

export function useRegister() {
  const navigate = useNavigate();

  return useMutation({
    mutationFn: async (data: RegisterRequest) => {
      const payload = await api.post<any>("/auth/register", data);
      const { user, token } = extractAuthPayload(payload);

      if (token) {
        localStorage.setItem("token", token);
      }

      return user;
    },
    onSuccess: () => {
      navigate("/login");
    },
  });
}

export function useVerifyStaffAccessCode() {
  return useMutation({
    mutationFn: async (data: { token: string }) => {
      const payload = await api.post<any>("/staff/onboarding/verify", data);
      return extractOnboardingPayload(payload);
    },
  });
}

export function useSetStaffPassword() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  return useMutation({
    mutationFn: async (data: { onboardingToken: string; password: string }) => {
      const payload = await api.post<any>(
        "/staff/onboarding/set-password",
        data,
      );
      const { user, token } = extractAuthPayload(payload);

      if (token) {
        localStorage.setItem("token", token);
      }

      return user;
    },
    onSuccess: (user) => {
      queryClient.setQueryData(["me"], user);

      if (user.role === "ADMIN") {
        navigate("/admin/dashboard");
      } else if (user.role === "SUPERVISOR") {
        navigate("/supervisor/dashboard");
      } else if (user.role === "TECHNICIAN") {
        navigate("/technician/dashboard");
      } else {
        navigate("/student/my-incidents");
      }
    },
  });
}

export function useLogout() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  return useMutation({
    mutationFn: async () => {
      localStorage.removeItem("token");
      return true;
    },
    onSuccess: () => {
      queryClient.clear();
      navigate("/login");
    },
  });
}

export function useAuthRedirect() {
  const { data: user, isLoading, error } = useMe();
  const navigate = useNavigate();

  const redirectToLogin = () => {
    navigate("/login");
  };

  const redirectToDashboard = () => {
    if (user?.role === "ADMIN") {
      navigate("/admin/dashboard");
    } else if (user?.role === "SUPERVISOR") {
      navigate("/supervisor/dashboard");
    } else if (user?.role === "TECHNICIAN") {
      navigate("/technician/dashboard");
    } else {
      navigate("/student/my-incidents");
    }
  };

  return {
    user,
    isLoading,
    isAuthenticated: !!user && !error,
    isAdmin: user?.role === "ADMIN",
    isSupervisor: user?.role === "SUPERVISOR",
    isTechnician: user?.role === "TECHNICIAN",
    isStudent: user?.role === "STUDENT",
    redirectToLogin,
    redirectToDashboard,
  };
}
