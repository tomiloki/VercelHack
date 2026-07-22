'use client'

import { motion } from 'framer-motion'
import { Card } from '@/components/ui/card'
import { CheckCircle2, Flame, Gift, ListChecks, Sparkles } from 'lucide-react'

type BalanceMeterProps = {
  completedItemsCount: number
  pendingItemsCount: number
  unlockedRewardsCount: number
  streak?: number
}

export function BalanceMeter({ completedItemsCount, pendingItemsCount, unlockedRewardsCount, streak = 0 }: BalanceMeterProps) {
  const totalItems = completedItemsCount + pendingItemsCount
  const completedPercent = totalItems > 0 ? Math.round((completedItemsCount / totalItems) * 100) : 0

  return (
    <Card className="relative overflow-hidden border-primary/15 bg-card/90 p-6 shadow-sm">
      <div className="absolute -right-16 -top-16 h-40 w-40 rounded-full bg-primary/10 blur-3xl" />
      <div className="absolute -bottom-20 left-10 h-48 w-48 rounded-full bg-treat/10 blur-3xl" />

      <div className="relative flex items-start justify-between gap-4">
        <div>
          <p className="mb-2 inline-flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
            <Sparkles className="h-3.5 w-3.5" />
            Claridad de hoy
          </p>
          <h2 className="font-serif text-2xl font-semibold text-foreground">Tu avance real</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Acciones concretas completadas y permisos conscientes desbloqueados.
          </p>
        </div>

        {streak > 0 && (
          <div className="flex items-center gap-2 rounded-full bg-accent/10 px-3 py-1.5 text-accent">
            <Flame className="h-4 w-4" />
            <span className="text-sm font-semibold">{streak} dias</span>
          </div>
        )}
      </div>

      <div className="relative mt-6 grid gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-positive/20 bg-positive/10 p-4">
          <div className="flex items-center gap-2 text-positive">
            <CheckCircle2 className="h-5 w-5" />
            <span className="text-sm font-medium">Completadas</span>
          </div>
          <p className="mt-2 text-3xl font-bold text-foreground">{completedItemsCount}</p>
        </div>

        <div className="rounded-2xl border border-border bg-background/70 p-4">
          <div className="flex items-center gap-2 text-foreground">
            <ListChecks className="h-5 w-5" />
            <span className="text-sm font-medium">Pendientes</span>
          </div>
          <p className="mt-2 text-3xl font-bold text-foreground">{pendingItemsCount}</p>
        </div>

        <div className="rounded-2xl border border-treat/25 bg-treat/10 p-4">
          <div className="flex items-center gap-2 text-treat">
            <Gift className="h-5 w-5" />
            <span className="text-sm font-medium">Permisos</span>
          </div>
          <p className="mt-2 text-3xl font-bold text-foreground">{unlockedRewardsCount}</p>
        </div>
      </div>

      <div className="relative mt-6 space-y-2">
        <div className="relative h-4 overflow-hidden rounded-full bg-muted">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${completedPercent}%` }}
            transition={{ duration: 0.6, ease: 'easeOut' }}
            className="absolute inset-y-0 left-0 rounded-full bg-positive"
          />
        </div>
        <div className="flex justify-between text-xs text-muted-foreground">
          <span>0%</span>
          <span>{completedPercent}% del plan</span>
        </div>
      </div>

      <div className="relative mt-5 rounded-2xl bg-muted/60 p-4 text-sm text-muted-foreground">
        {unlockedRewardsCount > 0
          ? 'Ya desbloqueaste permisos conscientes. Elegilos con intencion, no por impulso.'
          : completedItemsCount > 0
            ? 'Vas bien. Una accion corta mas puede desbloquear tu proximo permiso.'
            : 'Arranca con una accion pequena. El objetivo es movimiento, no perfeccion.'}
      </div>
    </Card>
  )
}
