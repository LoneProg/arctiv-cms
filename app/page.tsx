import Link from "next/link";
import { Shield, Users, LayoutDashboard, ArrowRight, CheckCircle } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function HomePage() {
  return (
    <main className="min-h-screen bg-background text-foreground font-sans">
      <Nav />
      <Hero />
      <Stats />
      <Features />
      <Roles />
      <CTA />
      <Footer />
    </main>
  );
}

function Nav() {
  return (
    <header className="sticky top-0 z-50 border-b border-border bg-background/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
        <Link href="/" className="text-xl font-bold tracking-tight text-foreground">
          Arctiv
        </Link>
        <nav className="hidden items-center gap-8 text-sm font-medium text-muted-foreground md:flex">
          <Link href="#features" className="hover:text-foreground transition-colors">Features</Link>
          <Link href="#roles" className="hover:text-foreground transition-colors">For You</Link>
        </nav>
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="sm" asChild>
            <Link href="/login">Log in</Link>
          </Button>
          <Button size="sm" asChild>
            <Link href="/register">Get started</Link>
          </Button>
        </div>
      </div>
    </header>
  );
}

function Hero() {
  return (
    <section className="mx-auto max-w-6xl px-6 py-24 md:py-36">
      <div className="max-w-3xl">
        <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-border bg-secondary px-4 py-1.5 text-sm text-muted-foreground">
          <span className="h-2 w-2 rounded-full bg-accent" />
          Secure social media collaboration — no shared passwords
        </div>
        <h1 className="mb-6 text-balance text-5xl font-bold leading-tight tracking-tight text-foreground md:text-6xl">
          Manage social media.<br />
          <span className="text-accent">Without the risk.</span>
        </h1>
        <p className="mb-10 max-w-xl text-lg leading-relaxed text-muted-foreground">
          Arctiv connects clients, managers, and agencies in one secure platform. Grant or revoke
          access at will — no credential sharing, no operational chaos.
        </p>
        <div className="flex flex-wrap items-center gap-4">
          <Button size="lg" asChild>
            <Link href="/register" className="flex items-center gap-2">
              Start for free <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
          <Button size="lg" variant="outline" asChild>
            <Link href="/login">Log in to dashboard</Link>
          </Button>
        </div>
      </div>
    </section>
  );
}

function Stats() {
  const items = [
    { value: "3 roles", label: "Client, Manager, Agency" },
    { value: "0 passwords", label: "Shared with anyone" },
    { value: "5 platforms", label: "Instagram, TikTok, X & more" },
    { value: "1 platform", label: "For everything" },
  ];
  return (
    <section className="border-y border-border bg-secondary">
      <div className="mx-auto grid max-w-6xl grid-cols-2 divide-x divide-border md:grid-cols-4">
        {items.map((item) => (
          <div key={item.value} className="px-8 py-10">
            <p className="text-3xl font-bold text-foreground">{item.value}</p>
            <p className="mt-1 text-sm text-muted-foreground">{item.label}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

function Features() {
  const features = [
    {
      icon: Shield,
      title: "Credential-free access",
      description:
        "Clients connect their accounts once and grant granular access per platform, per manager — revocable at any time.",
    },
    {
      icon: LayoutDashboard,
      title: "All-in-one workspace",
      description:
        "Content calendar, approval workflows, messaging, and reporting live in a single dashboard — no more juggling tools.",
    },
    {
      icon: Users,
      title: "Managers Hub",
      description:
        "Clients discover and hire vetted managers. Managers network, share insights, and grow their portfolio — all in one place.",
    },
  ];

  return (
    <section id="features" className="mx-auto max-w-6xl px-6 py-24">
      <div className="mb-14 max-w-xl">
        <p className="mb-3 text-sm font-semibold uppercase tracking-widest text-accent">
          Core Features
        </p>
        <h2 className="text-balance text-4xl font-bold tracking-tight text-foreground">
          Built for the way agencies actually work
        </h2>
      </div>
      <div className="grid gap-8 md:grid-cols-3">
        {features.map((f) => (
          <div key={f.title} className="rounded-xl border border-border bg-card p-8">
            <div className="mb-5 inline-flex rounded-lg bg-secondary p-3">
              <f.icon className="h-5 w-5 text-accent" />
            </div>
            <h3 className="mb-2 text-lg font-semibold text-card-foreground">{f.title}</h3>
            <p className="text-sm leading-relaxed text-muted-foreground">{f.description}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

function Roles() {
  const roles = [
    {
      label: "Client",
      color: "border-accent",
      badge: "bg-accent text-accent-foreground",
      benefits: [
        "Connect all your social accounts in one place",
        "Grant & revoke manager access per account",
        "Approve or reject content before it goes live",
        "Message your managers directly",
      ],
      cta: { href: "/register?role=client", text: "Join as a client" },
    },
    {
      label: "Manager",
      color: "border-primary",
      badge: "bg-primary text-primary-foreground",
      benefits: [
        "Manage all your clients from one workspace",
        "Plan, draft, and schedule content per client",
        "Network with peers on the Managers Hub",
        "Build your portfolio and get discovered",
      ],
      cta: { href: "/register?role=manager", text: "Join as a manager" },
    },
    {
      label: "Agency",
      color: "border-muted",
      badge: "bg-muted text-foreground",
      benefits: [
        "Add managers and assign them to clients",
        "Oversee all client accounts from one view",
        "Post thought leadership on the Hub",
        "Aggregate reporting across every client",
      ],
      cta: { href: "/register?role=agency", text: "Join as an agency" },
    },
  ];

  return (
    <section id="roles" className="bg-secondary py-24">
      <div className="mx-auto max-w-6xl px-6">
        <div className="mb-14 max-w-xl">
          <p className="mb-3 text-sm font-semibold uppercase tracking-widest text-accent">
            Three roles, one platform
          </p>
          <h2 className="text-balance text-4xl font-bold tracking-tight text-foreground">
            Designed for every stakeholder
          </h2>
        </div>
        <div className="grid gap-6 md:grid-cols-3">
          {roles.map((role) => (
            <div
              key={role.label}
              className={`rounded-xl border-2 ${role.color} bg-card p-8 flex flex-col gap-6`}
            >
              <span className={`inline-block self-start rounded-full px-3 py-1 text-xs font-semibold ${role.badge}`}>
                {role.label}
              </span>
              <ul className="flex flex-col gap-3">
                {role.benefits.map((b) => (
                  <li key={b} className="flex items-start gap-2 text-sm text-muted-foreground">
                    <CheckCircle className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                    {b}
                  </li>
                ))}
              </ul>
              <Button variant="outline" size="sm" className="mt-auto" asChild>
                <Link href={role.cta.href}>{role.cta.text}</Link>
              </Button>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function CTA() {
  return (
    <section className="mx-auto max-w-6xl px-6 py-24">
      <div className="rounded-2xl bg-primary px-10 py-16 text-center">
        <h2 className="mb-4 text-balance text-4xl font-bold text-primary-foreground">
          Ready to work without the risk?
        </h2>
        <p className="mb-8 text-lg text-primary-foreground/75">
          Set up your workspace in minutes. No credit card required.
        </p>
        <Button size="lg" variant="secondary" asChild>
          <Link href="/register" className="flex items-center gap-2">
            Create your account <ArrowRight className="h-4 w-4" />
          </Link>
        </Button>
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="border-t border-border">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-6 py-8 text-sm text-muted-foreground md:flex-row">
        <span className="font-semibold text-foreground">Arctiv</span>
        <span>© {new Date().getFullYear()} Arctiv. All rights reserved.</span>
        <div className="flex gap-6">
          <Link href="/login" className="hover:text-foreground transition-colors">Log in</Link>
          <Link href="/register" className="hover:text-foreground transition-colors">Sign up</Link>
        </div>
      </div>
    </footer>
  );
}
