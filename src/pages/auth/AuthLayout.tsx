import { BookOpen, Bot, ShieldCheck, Sparkles, Timer } from 'lucide-react'
import type { ReactNode } from 'react'

export function AuthLayout({ title, subtitle, children, footer }: { title: string; subtitle?: ReactNode; children: ReactNode; footer?: ReactNode }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="flex flex-col justify-center px-6 py-12 sm:px-12">
        <div className="mx-auto w-full max-w-sm">
          <div className="mb-8 flex items-center gap-2">
            <span className="flex size-9 items-center justify-center rounded-lg bg-brand-600 text-white">
              <Sparkles className="size-5" />
            </span>
            <span className="text-lg font-semibold tracking-tight text-slate-900">SmartDesk AI</span>
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">{title}</h1>
          {subtitle && <p className="mt-2 text-sm text-slate-500">{subtitle}</p>}
          <div className="mt-8">{children}</div>
          {footer && <div className="mt-8 text-center text-sm text-slate-500">{footer}</div>}
        </div>
      </div>
      <div className="relative hidden overflow-hidden bg-slate-900 lg:flex lg:flex-col lg:justify-center lg:px-16">
        <div className="absolute -top-24 -right-24 size-96 rounded-full bg-brand-600/30 blur-3xl" aria-hidden />
        <div className="relative max-w-md">
          <h2 className="text-3xl font-semibold leading-tight text-white">The AI-powered IT service desk for modern teams.</h2>
          <p className="mt-4 text-slate-300">Resolve issues faster with grounded AI answers, smart triage and SLA automation – with humans always in control.</p>
          <ul className="mt-10 space-y-5 text-sm text-slate-200">
            {[
              [Bot, 'AI assistant answers from your own knowledge base, with sources'],
              [Timer, 'SLA tracking, escalations and real-time notifications'],
              [BookOpen, 'Knowledge base with document indexing'],
              [ShieldCheck, 'Strict tenant isolation and role-based access'],
            ].map(([Icon, text], i) => {
              const I = Icon as typeof Bot
              return (
                <li key={i} className="flex items-center gap-3">
                  <span className="flex size-8 items-center justify-center rounded-lg bg-white/10">
                    <I className="size-4" />
                  </span>
                  {text as string}
                </li>
              )
            })}
          </ul>
        </div>
      </div>
    </div>
  )
}
