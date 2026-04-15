import React from "react";
import { motion } from "framer-motion";
import { GraduationCap, ShieldCheck } from "lucide-react";
import { cn } from "@/lib/utils";

export type AuthRole = "STUDENT" | "STAFF";

interface RoleSelectorProps {
  selectedRole: AuthRole;
  onRoleChange: (role: AuthRole) => void;
}

export function RoleSelector({ selectedRole, onRoleChange }: RoleSelectorProps) {
  const roles = [
    {
      id: "STUDENT" as AuthRole,
      label: "Student",
      icon: GraduationCap,
      description: "Report and track campus incidents",
    },
    {
      id: "STAFF" as AuthRole,
      label: "Staff",
      icon: ShieldCheck,
      description: "Manage incidents & maintenance",
    },
  ];

  return (
    <div className="grid grid-cols-2 gap-4">
      {roles.map((role) => {
        const Icon = role.icon;
        const isSelected = selectedRole === role.id;

        return (
          <motion.button
            key={role.id}
            type="button"
            onClick={() => onRoleChange(role.id)}
            className={cn(
              "relative flex flex-col items-center justify-center p-6 rounded-xl border-2 transition-all duration-200",
              "bg-white",
              isSelected 
                ? "border-primary bg-primary/5" 
                : "border-border hover:border-gray-300"
            )}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
          >
            <div className={cn(
              "w-12 h-12 rounded-full flex items-center justify-center mb-3 transition-colors",
              isSelected ? "bg-primary/10" : "bg-gray-100"
            )}>
              <Icon className={cn(
                "w-6 h-6",
                isSelected ? "text-primary" : "text-muted-foreground"
              )} />
            </div>
            
            <span className={cn(
              "font-semibold text-base",
              isSelected ? "text-primary" : "text-foreground"
            )}>
              {role.label}
            </span>
            
            <span className={cn(
              "text-xs mt-1 text-center",
              isSelected ? "text-primary/70" : "text-muted-foreground"
            )}>
              {role.description}
            </span>
          </motion.button>
        );
      })}
    </div>
  );
}
