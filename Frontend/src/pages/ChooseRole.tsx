import React from "react";
import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { GraduationCap, ShieldCheck, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";

const ChooseRole = () => {
  const roles = [
    {
      id: "student",
      title: "Student Portal",
      description: "Report campus incidents, track your submissions, and stay informed about safety updates.",
      icon: GraduationCap,
      color: "primary",
      link: "/login?role=student",
      features: ["Report incidents", "Track submissions", "View updates"],
    },
    {
      id: "staff",
      title: "Staff / Admin Portal",
      description: "Manage incidents, maintenance tasks, locations, and generate reports across campus.",
      icon: ShieldCheck,
      color: "primary",
      link: "/login?role=staff",
      features: ["Manage incidents", "Schedule maintenance", "View analytics"],
    },
  ];

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-background px-4 py-12">
      <div className="w-full max-w-4xl">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-12"
        >
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-primary mb-6">
            <span className="text-3xl text-white font-bold">U</span>
          </div>
          <h1 className="text-3xl font-bold text-foreground mb-3">
            Campus Incident Management
          </h1>
          <p className="text-muted-foreground text-lg max-w-xl mx-auto">
            University of South Wales - Choose your portal to continue
          </p>
        </motion.div>

        {/* Role Cards */}
        <div className="grid md:grid-cols-2 gap-6">
          {roles.map((role, index) => {
            const Icon = role.icon;
            return (
              <motion.div
                key={role.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
              >
                <Link to={role.link} className="block h-full">
                  <div className="group relative h-full bg-white rounded-xl border border-border p-8 shadow-sm hover:shadow-md hover:border-primary/30 transition-all duration-200">
                    {/* Icon */}
                    <div className={`w-14 h-14 rounded-xl bg-primary/10 flex items-center justify-center mb-6 group-hover:bg-primary/20 transition-colors`}>
                      <Icon className="w-7 h-7 text-primary" />
                    </div>

                    {/* Content */}
                    <h2 className="text-xl font-bold text-foreground mb-2">
                      {role.title}
                    </h2>
                    <p className="text-muted-foreground text-sm mb-6">
                      {role.description}
                    </p>

                    {/* Features */}
                    <ul className="space-y-2 mb-8">
                      {role.features.map((feature) => (
                        <li key={feature} className="flex items-center gap-2 text-sm text-muted-foreground">
                          <div className="w-1.5 h-1.5 rounded-full bg-primary" />
                          {feature}
                        </li>
                      ))}
                    </ul>

                    {/* Button */}
                    <div className="flex items-center gap-2 text-primary font-medium group-hover:gap-3 transition-all">
                      Continue
                      <ArrowRight className="w-4 h-4" />
                    </div>
                  </div>
                </Link>
              </motion.div>
            );
          })}
        </div>

        {/* Footer */}
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3 }}
          className="text-center text-sm text-muted-foreground mt-10"
        >
          Need help? Contact{" "}
          <a href="mailto:support@usw.ac.uk" className="text-primary hover:underline">
            support@usw.ac.uk
          </a>
        </motion.p>
      </div>
    </div>
  );
};

export default ChooseRole;
