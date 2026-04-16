import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { api } from "@/lib/api";
import type {
  LoginRequest,
  RegisterRequest,
  User,
  VerifyStaffAccessCodeResponse,
} from "@/types";

type AuthResponsePayload =
  | {
      user?: User;
      token?: string;
      data?: {
        user?: User;
        token?: string;
        onboardingToken?: string;
      };
    }
  | undefined;

type VerifyStaffAccessCodeInput =
  | {
      token: string;
      email?: never;
      accessCode?: never;
    }
  | {
      email: string;
      accessCode: string;
      token?: never;
    };

function extractUserFromAuthResponse(payload: AuthResponsePayload): {
  user: User;
  token?: string;
} {
  const rootUser = payload?.user;
  const rootToken = payload?.token;

  const nestedUser = payload?.data?.user;
  const nestedToken = payload?.data?.token;

  const user = rootUser || nestedUser;
  const token = rootToken || nestedToken;

  if (!user) {
    throw new Error("Invalid authentication response");
  }

  return { user, token };
}

function extractVerifyResponse(payload: any): VerifyStaffAccessCodeResponse {
  const data = payload?.data ?? payload;

  if (!data?.onboardingToken || !data?.user) {
    throw new Error("Invalid onboarding verification response");
  }

  return {
    onboardingToken: data.onboardingToken,
    user: data.user,
  };
}

export function useLogin() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (credentials: LoginRequest) => {
      const payload = await api.post<AuthResponsePayload>(
        "/auth/login",
        credentials,
      );

      const { user, token } = extractUserFromAuthResponse(payload);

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
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: RegisterRequest) => {
      const payload = await api.post<AuthResponsePayload>(
        "/auth/register",
        data,
      );

      const { user, token } = extractUserFromAuthResponse(payload);

      if (token) {
        localStorage.setItem("token", token);
      }

      return user;
    },
    onSuccess: (user) => {
      queryClient.setQueryData(["me"], user);
      navigate("/student/my-incidents");
    },
  });
}

export function useMe() {
  return useQuery<User>({
    queryKey: ["me"],
    queryFn: async () => {
      const payload = await api.get<AuthResponsePayload>("/auth/me");
      const { user } = extractUserFromAuthResponse(payload);
      return user;
    },
    retry: false,
  });
}

export function useLogout() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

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

export function useVerifyStaffAccessCode() {
  return useMutation({
    mutationFn: async (
      payload: VerifyStaffAccessCodeInput,
    ): Promise<VerifyStaffAccessCodeResponse> => {
      const response = await api.post<any>("/staff/onboarding/verify", payload);
      return extractVerifyResponse(response);
    },
  });
}

export function useSetStaffPassword() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: {
      onboardingToken: string;
      password: string;
    }) => {
      const response = await api.post<AuthResponsePayload>(
        "/staff/onboarding/set-password",
        payload,
      );

      const { user, token } = extractUserFromAuthResponse(response);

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

export function useUpdateMe() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: { fullName: string }) => {
      const response = await api.patch<any>("/users/me", payload);
      const data = response?.data ?? response;

      if (!data?.id) {
        throw new Error("Invalid profile update response");
      }

      return data as User;
    },
    onSuccess: (updatedUser) => {
      queryClient.setQueryData(["me"], updatedUser);
    },
  });
}

export function useChangePassword() {
  return useMutation({
    mutationFn: async (payload: {
      currentPassword: string;
      newPassword: string;
    }) => {
      const response = await api.patch<any>("/users/me/password", payload);
      return response?.data ?? response;
    },
  });
}
