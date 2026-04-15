"use client";

import React from "react";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";

interface DisplayCardProps {
  className?: string;
  icon?: React.ReactNode;
  title?: string;
  description?: string;
  date?: string;
  iconClassName?: string;
  titleClassName?: string;
}

function DisplayCard({
  className,
  icon,
  title = "Featured",
  description = "Discover amazing content",
  date = "Just now",
  iconClassName = "text-primary",
  titleClassName = "text-primary",
}: DisplayCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      viewport={{ once: true }}
      className={cn(
        "relative flex h-36 w-[22rem] select-none flex-col justify-between rounded-lg border border-border bg-white p-4 shadow-sm transition-all duration-300 hover:shadow-md hover:border-primary/30",
        className
      )}
    >
      <div className="flex items-center gap-3">
        <span className={cn("text-2xl", iconClassName)}>{icon}</span>
        <p className={cn("text-lg font-semibold", titleClassName)}>{title}</p>
      </div>
      <p className="text-sm text-muted-foreground line-clamp-2">{description}</p>
      <p className="text-xs text-muted-foreground">{date}</p>
    </motion.div>
  );
}

interface DisplayCardsProps {
  cards?: DisplayCardProps[];
}

function DisplayCards({ cards }: DisplayCardsProps) {
  const defaultCards: DisplayCardProps[] = [
    {
      icon: "⚡",
      title: "Report Issues Fast",
      description: "Submit incidents in seconds with our streamlined reporting system",
      date: "Real-time",
      iconClassName: "text-amber-500",
      titleClassName: "text-amber-600",
    },
    {
      icon: "📊",
      title: "Track Status Updates",
      description: "Monitor the progress of your reports from submission to resolution",
      date: "Live tracking",
      iconClassName: "text-primary",
      titleClassName: "text-primary",
      className: "translate-x-8 translate-y-4",
    },
    {
      icon: "🔍",
      title: "Staff Dashboards & Insights",
      description: "Powerful analytics and management tools for maintenance teams",
      date: "Data-driven",
      iconClassName: "text-green-600",
      titleClassName: "text-green-600",
      className: "translate-x-16 translate-y-8",
    },
  ];

  const displayCards = cards || defaultCards;

  return (
    <div className="relative flex flex-col gap-4 py-8">
      {displayCards.map((card, index) => (
        <DisplayCard
          key={index}
          {...card}
          className={cn(card.className)}
        />
      ))}
    </div>
  );
}

export { DisplayCard, DisplayCards };
