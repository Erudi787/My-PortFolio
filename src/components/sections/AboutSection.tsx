// src/components/sections/AboutSection.tsx — design/rei
import Link from 'next/link';
import { Code, Server, Database, Wrench } from 'lucide-react';
import { profile } from '../../../lib/profile';

const capabilityIcons = {
  backend: Server,
  database: Database,
  frontend: Code,
  devops: Wrench,
} as const;

export default function AboutSection() {
  return (
    <section id="about" className="py-24 px-4 relative">
      <div className="container mx-auto max-w-5xl">
        <div className="mb-12">
          <p className="text-[11px] font-mono uppercase tracking-[0.22em] text-primary mb-3 inline-flex items-baseline gap-1.5">
            <span aria-hidden="true">[</span>
            <span className="text-muted-foreground">§ 02</span>
            <span aria-hidden="true" className="text-muted-foreground">·</span>
            <span>About</span>
            <span aria-hidden="true">]</span>
          </p>
          <h2 className="text-3xl md:text-4xl font-bold">
            About <span className="text-primary">Me</span>
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-12 items-center">
          {/* Prose column */}
          <div className="space-y-6">
            <h3 className="text-2xl font-semibold">
              {profile.headline}
            </h3>

            {profile.bio.map((paragraph) => (
              <p key={paragraph} className="text-muted-foreground">
                {paragraph}
              </p>
            ))}

            <div className="flex flex-col sm:flex-row gap-4 pt-4 justify-center">
              <Link href="/contact" className="cosmic-button">
                Get In Touch
              </Link>

              <a
                href="/resume/Elwison Denampo Resume.pdf"
                download
                className="px-6 py-2 rounded-full border border-primary text-primary hover:bg-primary/10 transition-colors duration-300"
              >
                Download CV
              </a>
            </div>
          </div>

          {/* 4 capability cards */}
          <div className="grid grid-cols-1 gap-6">
            {profile.capabilities.map((cap) => {
              const Icon = capabilityIcons[cap.id];
              return (
                <div key={cap.id} className="gradient-border p-6 card-hover">
                  <div className="flex items-start gap-4">
                    <div className="p-3 rounded-full bg-primary/10">
                      <Icon className="h-6 w-6 text-primary" />
                    </div>
                    <div className="text-left">
                      <h4 className="font-semibold text-lg">{cap.title}</h4>
                      <p className="text-muted-foreground">{cap.body}</p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
