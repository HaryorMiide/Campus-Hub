"use client";

import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";
import type { LucideIcon } from "lucide-react";

export interface Tab {
  title: string;
  icon: LucideIcon;
  type?: "separator";
  onClick?: () => void;
}

interface ExpandableTabsProps {
  tabs: Tab[];
  className?: string;
  activeColor?: string;
  onTabChange?: (index: number | null) => void;
}

export function ExpandableTabs({
  tabs,
  className,
  activeColor = "hsl(199, 89%, 48%)",
  onTabChange,
}: ExpandableTabsProps) {
  const [selected, setSelected] = useState<number | null>(null);
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  const handleSelect = (index: number) => {
    const tab = tabs[index];
    if (tab.type === "separator") return;
    
    if (tab.onClick) {
      tab.onClick();
      return;
    }
    
    const newSelected = selected === index ? null : index;
    setSelected(newSelected);
    onTabChange?.(newSelected);
  };

  return (
    <div
      className={cn(
        "flex items-center gap-2 rounded-full border border-border bg-card/80 backdrop-blur-sm p-1.5",
        className
      )}
    >
      {tabs.map((tab, index) => {
        if (tab.type === "separator") {
          return (
            <div
              key={`separator-${index}`}
              className="h-6 w-px bg-border mx-1"
            />
          );
        }

        const Icon = tab.icon;
        const isSelected = selected === index;
        const isHovered = hoveredIndex === index;

        return (
          <motion.button
            key={tab.title}
            onClick={() => handleSelect(index)}
            onMouseEnter={() => setHoveredIndex(index)}
            onMouseLeave={() => setHoveredIndex(null)}
            className={cn(
              "relative flex items-center gap-2 rounded-full px-3 py-2 text-sm font-medium transition-colors",
              isSelected
                ? "text-primary-foreground"
                : "text-muted-foreground hover:text-foreground"
            )}
            layout
          >
            <AnimatePresence>
              {isSelected && (
                <motion.div
                  layoutId="expandable-tabs-bg"
                  className="absolute inset-0 rounded-full"
                  style={{ backgroundColor: activeColor }}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.2 }}
                />
              )}
            </AnimatePresence>
            <span className="relative z-10">
              <Icon className="h-4 w-4" />
            </span>
            <AnimatePresence mode="popLayout">
              {(isSelected || isHovered) && (
                <motion.span
                  className="relative z-10 whitespace-nowrap"
                  initial={{ width: 0, opacity: 0 }}
                  animate={{ width: "auto", opacity: 1 }}
                  exit={{ width: 0, opacity: 0 }}
                  transition={{ duration: 0.2 }}
                >
                  {tab.title}
                </motion.span>
              )}
            </AnimatePresence>
          </motion.button>
        );
      })}
    </div>
  );
}
