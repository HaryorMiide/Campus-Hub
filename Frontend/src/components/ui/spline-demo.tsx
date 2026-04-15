"use client";

import { SplineScene } from "@/components/ui/spline";
import { Card } from "@/components/ui/card";
import { Spotlight } from "@/components/ui/spotlight";

export function SplineSceneBasic() {
  return (
    <Card className="w-full h-[500px] bg-card/50 relative overflow-hidden border-border">
      <Spotlight
        className="-top-40 left-0 md:left-60 md:-top-20"
        fill="hsl(199, 89%, 48%)"
      />

      <div className="flex h-full">
        {/* Left content */}
        <div className="flex-1 p-8 relative z-10 flex flex-col justify-center">
          <h1 className="text-4xl md:text-5xl font-bold bg-clip-text text-transparent bg-gradient-to-b from-foreground to-muted-foreground">
            Smart Campus
          </h1>
          <p className="mt-4 text-muted-foreground max-w-lg">
            Report incidents, track maintenance, and keep your campus running smoothly
            with our AI-powered platform.
          </p>
        </div>

        {/* Right content - Spline scene */}
        <div className="flex-1 relative">
          <SplineScene
            scene="https://prod.spline.design/kZDDjO5HuC9GJUM2/scene.splinecode"
            className="w-full h-full"
          />
        </div>
      </div>
    </Card>
  );
}
