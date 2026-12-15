'use client'

import Link from 'next/link'
import { ClipboardPlus, LayoutDashboard, ListChecks } from 'lucide-react'
import { useRequireAuth } from '@/lib/auth'
import UserBar from '@/components/auth/UserBar'
import AppHeader from '@/components/layout/AppHeader'
import AuthState from '@/components/layout/AuthState'

export default function Home() {
  const { session, profile, loading, error } = useRequireAuth()

  if (error || loading || !session) return <AuthState error={error} />

  return (
    <>
      <AppHeader
        title="Mitigación del Riesgo Eléctrico"
        actions={<UserBar email={session.user.email} profile={profile} />}
      />
      <main className="mx-auto flex max-w-3xl flex-col gap-8 p-8">
        <p className="text-foreground/70">
          Programa de Mitigación del Riesgo Eléctrico: espesor de columnas (Anexo 1), comprobación de ID (Anexo 2) y medición de P.A.T. (Anexo 3).
        </p>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Link
            href="/ordenes/nueva"
            className="flex flex-col gap-3 rounded-fluent border border-border bg-surface p-6 shadow-sm transition-colors hover:border-accent hover:bg-surface-alt"
          >
            <ClipboardPlus className="h-8 w-8 text-accent" />
            <span className="text-base font-semibold text-foreground">Cargar orden de servicio</span>
            <span className="text-sm text-foreground/60">Crear una orden o agregar los Anexos 1, 2 y 3 a una existente.</span>
          </Link>
          <Link
            href="/ordenes"
            className="flex flex-col gap-3 rounded-fluent border border-border bg-surface p-6 shadow-sm transition-colors hover:border-accent hover:bg-surface-alt"
          >
            <ListChecks className="h-8 w-8 text-accent" />
            <span className="text-base font-semibold text-foreground">Ver registros cargados</span>
            <span className="text-sm text-foreground/60">Consultar y exportar los registros de cada anexo.</span>
          </Link>
          <Link
            href="/dashboard"
            className="flex flex-col gap-3 rounded-fluent border border-border bg-surface p-6 shadow-sm transition-colors hover:border-accent hover:bg-surface-alt"
          >
            <LayoutDashboard className="h-8 w-8 text-accent" />
            <span className="text-base font-semibold text-foreground">Dashboard</span>
            <span className="text-sm text-foreground/60">Resultados y comparativa por empresa de los tres anexos.</span>
          </Link>
        </div>
      </main>
    </>
  )
}
