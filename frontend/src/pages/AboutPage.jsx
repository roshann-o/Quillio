import { Link } from 'react-router-dom';
import { Feather, Shield, Layers, Sparkles, ArrowRight } from 'lucide-react';
import { useDocumentMeta } from '../hooks/useDocumentMeta';

export default function AboutPage() {
  useDocumentMeta({
    title: 'About Quillio',
    description: 'The editorial vision and philosophy behind Quillio.',
  });

  const pillars = [
    {
      icon: Feather,
      title: 'Calm Reading & Writing',
      desc: 'Generous margins, warm paper tones, and serif headlines keep attention exactly where it belongs: on the words.',
    },
    {
      icon: Layers,
      title: 'Full-Stack Architecture',
      desc: 'Powered by React, Vite, Tailwind CSS, Node.js, Express, and MongoDB with clean REST APIs and reusable components.',
    },
    {
      icon: Shield,
      title: 'Thoughtful Security',
      desc: 'Protected with bcrypt password hashing, JWT authentication, role-based moderation, rate limiting, and sanitized Markdown.',
    },
    {
      icon: Sparkles,
      title: 'Built for Every Voice',
      desc: 'From private drafts to published essays, every writer gets a personal dashboard, author profile, and engaged readership.',
    },
  ];

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
      <div className="text-center max-w-2xl mx-auto">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-accent mb-3">
          Our Story
        </p>
        <h1 className="font-serif text-4xl sm:text-5xl font-semibold text-ink tracking-[-0.02em] leading-tight">
          A quieter corner of the internet for meaningful writing.
        </h1>
        <p className="mt-5 text-muted text-base sm:text-lg leading-relaxed">
          Quillio was designed around a simple belief: sharing an idea online shouldn&apos;t feel
          like competing in a noisy feed. Every idea deserves a story—and a calm room to be read.
        </p>
      </div>

      <div className="mt-14 overflow-hidden rounded-[24px] border border-border bg-surface shadow-card">
        <img
          src="https://images.unsplash.com/photo-1455390582262-044cdead277a?auto=format&fit=crop&w=1600&q=85"
          alt="Fountain pen resting on a warm notebook"
          className="w-full h-72 sm:h-96 object-cover"
        />
      </div>

      <div className="mt-14 grid grid-cols-1 md:grid-cols-2 gap-6">
        {pillars.map(({ icon: Icon, title, desc }) => (
          <div key={title} className="card-editorial p-7">
            <div className="h-11 w-11 rounded-2xl bg-accent-soft text-accent flex items-center justify-center mb-4">
              <Icon className="h-5 w-5" />
            </div>
            <h2 className="font-serif text-2xl font-semibold text-ink">{title}</h2>
            <p className="mt-2.5 text-sm text-muted leading-relaxed">{desc}</p>
          </div>
        ))}
      </div>

      <div className="mt-16 rounded-[24px] border border-border bg-surface p-10 text-center shadow-card">
        <h2 className="font-serif text-3xl font-semibold text-ink">Ready to publish your first story?</h2>
        <p className="mt-2 text-muted text-sm max-w-md mx-auto">
          Create a free account in seconds and start drafting in our distraction-free Markdown editor.
        </p>
        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <Link to="/register" className="btn-primary px-7">
            Get Started <ArrowRight className="h-4 w-4" />
          </Link>
          <Link to="/explore" className="btn-secondary px-7">
            Explore Stories
          </Link>
        </div>
      </div>
    </div>
  );
}
