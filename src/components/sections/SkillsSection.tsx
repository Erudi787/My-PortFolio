// src/components/sections/SkillsSection.tsx — design/rei
import { Layout, Server, Database, Terminal } from 'lucide-react';
import { skillGroups } from '../../../lib/profile';

const groupIcons = {
  frontend: Layout,
  backend: Server,
  database: Database,
  tools: Terminal,
} as const;

export default function SkillsSection() {
  return (
    <section id="skills" className="py-24 px-4 relative">
      <div className="container mx-auto max-w-5xl">
        <div className="mb-16">
          <p className="text-[11px] font-mono uppercase tracking-[0.22em] text-primary mb-3 inline-flex items-baseline gap-1.5">
            <span aria-hidden="true">[</span>
            <span className="text-muted-foreground">§ 04</span>
            <span aria-hidden="true" className="text-muted-foreground">·</span>
            <span>Skills</span>
            <span aria-hidden="true">]</span>
          </p>
          <h2 className="text-3xl md:text-4xl font-bold mb-3">
            Technical <span className="text-primary">Repertoire</span>
          </h2>
          <p className="text-muted-foreground max-w-2xl">
            A list of technologies I use to build robust and scalable digital solutions.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {skillGroups.map((category) => {
            const Icon = groupIcons[category.id];
            return (
            <div
              key={category.id}
              className="gradient-border p-8 card-hover group bg-card/50 backdrop-blur-sm"
            >
              <div className="flex items-center gap-4 mb-6">
                <div className="p-3 rounded-xl bg-primary/10 group-hover:bg-primary/20 transition-colors duration-300">
                  <Icon className="w-6 h-6 text-primary" />
                </div>
                <div className="text-left">
                  <h3 className="text-xl font-bold text-foreground group-hover:text-primary transition-colors duration-300">
                    {category.title}
                  </h3>
                  <p className="text-sm text-muted-foreground mt-1">
                    {category.description}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                {category.skills.map((skill, idx) => (
                  <span
                    key={idx}
                    className="px-3 py-1 text-sm font-medium border border-border rounded-full bg-secondary text-secondary-foreground transition-all duration-300 hover:text-primary hover:shadow-[0_0_10px_hsl(var(--primary))] cursor-default select-none"
                  >
                    {skill}
                  </span>
                ))}
              </div>
            </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
