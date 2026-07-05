'use client'

import { useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import { Bot, ChevronRight, Gift, MessageCircle, Sparkles, Target, TimerReset } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Textarea } from '@/components/ui/textarea'
import {
  buildOnboardingPersistenceInput,
  buildOnboardingSummary,
  createEmptyOnboardingDraft,
  resolveGoalSelection,
  splitNaturalLanguageList,
  type HabitQuestOnboardingDraft,
} from '@/lib/ai/habitquest-onboarding'
import { GOALS } from '@/lib/types'

type OnboardingStep = 'displayName' | 'goals' | 'activities' | 'rewards' | 'review'

type ChatMessage = {
  role: 'assistant' | 'user'
  text: string
}

const STEP_PROMPTS: Record<Exclude<OnboardingStep, 'review'>, string> = {
  displayName: 'Hola. Soy HabitQuest. Para arrancar rapido: como queres que te llame?',
  goals: 'Buenisimo. Que queres mejorar hoy? Podes escribirlo o tocar algunos objetivos sugeridos.',
  activities: 'Que acciones simples te sirven? Ejemplo: caminar 10 minutos, respirar, ordenar el escritorio. Si no sabes, escribi no.',
  rewards: 'Ultimo paso: que permisos conscientes queres desbloquear? Ejemplo: un episodio, gaming, cafe especial. Si no aplica, escribi no.',
}

function isSkipAnswer(input: string) {
  return /^(no|ninguna|ninguno|nada|skip|paso)$/i.test(input.trim())
}

function UserBubble({ text }: { text: string }) {
  return (
    <div className="ml-auto max-w-[85%] rounded-3xl rounded-br-md bg-primary px-4 py-3 text-sm text-primary-foreground shadow-sm">
      {text}
    </div>
  )
}

function AssistantBubble({ text }: { text: string }) {
  return (
    <div className="max-w-[90%] rounded-3xl rounded-bl-md border border-border bg-card px-4 py-3 text-sm text-foreground shadow-sm">
      {text}
    </div>
  )
}

type OnboardingProps = {
  onCompleted: () => void
}

export function Onboarding({ onCompleted }: OnboardingProps) {
  const router = useRouter()
  const [draft, setDraft] = useState<HabitQuestOnboardingDraft>(createEmptyOnboardingDraft)
  const [step, setStep] = useState<OnboardingStep>('displayName')
  const [input, setInput] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)
  const [messages, setMessages] = useState<ChatMessage[]>([{ role: 'assistant', text: STEP_PROMPTS.displayName }])

  const selectedGoals = draft.goalIds
  const canSubmit = input.trim().length > 0 || (step === 'goals' && selectedGoals.length > 0)

  const goalSuggestions = useMemo(
    () => GOALS.map((goal) => ({ id: goal.id, label: goal.name, description: goal.description })),
    [],
  )

  const handleGoalToggle = (goalId: string) => {
    setDraft((current) => ({
      ...current,
      goalIds: current.goalIds.includes(goalId)
        ? current.goalIds.filter((candidate) => candidate !== goalId)
        : [...current.goalIds, goalId],
    }))
  }

  const pushAssistantPrompt = (next: Exclude<OnboardingStep, 'review'>) => {
    setMessages((current) => [...current, { role: 'assistant', text: STEP_PROMPTS[next] }])
  }

  const moveToReview = (updatedDraft: HabitQuestOnboardingDraft) => {
    setStep('review')
    setMessages((current) => [
      ...current,
      {
        role: 'assistant',
        text: `Perfecto. Te resumo lo minimo para arrancar:
${buildOnboardingSummary(updatedDraft)}

Si te cierra, completo el setup y te abro el dashboard.`,
      },
    ])
  }

  const handleConversationStep = () => {
    const userText =
      step === 'goals' && !input.trim().length && selectedGoals.length
        ? selectedGoals
            .map((goalId) => GOALS.find((goal) => goal.id === goalId)?.name)
            .filter((value): value is string => Boolean(value))
            .join(', ')
        : input.trim()

    if (!userText) return

    setError(null)
    setMessages((current) => [...current, { role: 'user', text: userText }])
    setInput('')

    if (step === 'displayName') {
      setDraft((current) => ({ ...current, displayName: userText }))
      setStep('goals')
      pushAssistantPrompt('goals')
      return
    }

    if (step === 'goals') {
      const resolvedGoalIds = Array.from(new Set([...selectedGoals, ...resolveGoalSelection(userText)]))

      if (!resolvedGoalIds.length) {
        setMessages((current) => [
          ...current,
          {
            role: 'assistant',
            text: 'Todavia no pude mapear esos objetivos. Elegi alguno sugerido o decimelo mas concreto, por ejemplo: foco, descanso o menos estres.',
          },
        ])
        return
      }

      setDraft((current) => ({ ...current, goalIds: resolvedGoalIds }))
      setStep('activities')
      pushAssistantPrompt('activities')
      return
    }

    if (step === 'activities') {
      const desiredActivities = isSkipAnswer(userText) ? [] : splitNaturalLanguageList(userText)
      const updatedDraft = { ...draft, desiredActivities }

      setDraft(updatedDraft)
      setStep('rewards')
      pushAssistantPrompt('rewards')
      return
    }

    if (step === 'rewards') {
      const desiredRewards = isSkipAnswer(userText) ? [] : splitNaturalLanguageList(userText)
      const updatedDraft = { ...draft, desiredRewards }

      setDraft(updatedDraft)
      moveToReview(updatedDraft)
    }
  }

  const handleCompleteOnboarding = async () => {
    const payload = buildOnboardingPersistenceInput(draft)

    if (!payload.goalIds.length) {
      setError('Te falta al menos un objetivo para completar el setup.')
      return
    }

    setIsSaving(true)
    setError(null)

    try {
      const response = await fetch('/api/onboarding/complete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })

      const result = (await response.json()) as { ok: boolean; error?: string }

      if (!response.ok || !result.ok) {
        setError(result.error ?? 'No pude guardar el setup.')
        return
      }

      setMessages((current) => [
        ...current,
        { role: 'assistant', text: 'Listo. Ya guarde lo minimo para arrancar. Vamos al dashboard.' },
      ])

      router.refresh()
      onCompleted()
    } catch {
      setError('Hubo un problema al guardar el setup.')
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <div className="min-h-screen bg-background px-4 py-6 md:px-8">
      <div className="mx-auto grid max-w-6xl gap-6 lg:grid-cols-[0.9fr_1.1fr]">
        <Card className="overflow-hidden border-primary/15 bg-gradient-to-br from-primary/12 via-card to-positive/10 p-6">
          <div className="flex h-full flex-col justify-between">
            <div>
              <p className="inline-flex items-center gap-2 rounded-full bg-background/75 px-3 py-1 text-xs font-medium text-primary">
                <Bot className="h-3.5 w-3.5" />
                Setup corto
              </p>
              <h1 className="mt-4 font-serif text-4xl font-semibold tracking-tight text-foreground">
                Tres respuestas y ya tenes un plan para hoy.
              </h1>
              <p className="mt-4 text-base leading-7 text-muted-foreground">
                No queremos otro formulario eterno. Con nombre, objetivo y un par de preferencias alcanza para darte
                acciones utiles ahora.
              </p>

              <div className="mt-6 space-y-3">
                <div className="flex items-start gap-3 rounded-2xl bg-background/70 p-4">
                  <Target className="mt-0.5 h-5 w-5 text-primary" />
                  <div>
                    <p className="font-medium text-foreground">Objetivo del dia</p>
                    <p className="text-sm text-muted-foreground">Foco, descanso, energia, estres o balance digital.</p>
                  </div>
                </div>
                <div className="flex items-start gap-3 rounded-2xl bg-background/70 p-4">
                  <TimerReset className="mt-0.5 h-5 w-5 text-primary" />
                  <div>
                    <p className="font-medium text-foreground">Acciones realistas</p>
                    <p className="text-sm text-muted-foreground">Pasos chicos, concretos y posibles en un dia normal.</p>
                  </div>
                </div>
                <div className="flex items-start gap-3 rounded-2xl bg-background/70 p-4">
                  <Gift className="mt-0.5 h-5 w-5 text-primary" />
                  <div>
                    <p className="font-medium text-foreground">Permisos conscientes</p>
                    <p className="text-sm text-muted-foreground">Recompensas desbloqueadas por reglas visibles, no por esfuerzo arbitrario.</p>
                  </div>
                </div>
              </div>
            </div>

            <p className="mt-6 text-sm text-muted-foreground">
              Si no sabes que responder, escribi no y el coach arranca con defaults sanos.
            </p>
          </div>
        </Card>

        <Card className="border-border/80 p-4">
          <div className="mb-4 flex items-center justify-between gap-3 border-b border-border/70 pb-4">
            <div>
              <p className="text-sm font-medium text-foreground">Coach HabitQuest</p>
              <p className="text-sm text-muted-foreground">Responde natural. El setup no deberia tomar mas de un minuto.</p>
            </div>
            <div className="rounded-2xl bg-primary/10 p-3 text-primary">
              <Sparkles className="h-5 w-5" />
            </div>
          </div>

          <div className="space-y-3">
            {messages.map((message, index) => (
              <motion.div
                key={`${message.role}-${index}`}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className={message.role === 'user' ? 'flex justify-end' : 'flex justify-start'}
              >
                {message.role === 'user' ? <UserBubble text={message.text} /> : <AssistantBubble text={message.text} />}
              </motion.div>
            ))}
          </div>

          {step === 'goals' && (
            <div className="mt-4 flex flex-wrap gap-2">
              {goalSuggestions.map((goal) => {
                const selected = selectedGoals.includes(goal.id)
                return (
                  <Button
                    key={goal.id}
                    type="button"
                    variant={selected ? 'default' : 'outline'}
                    className="rounded-full"
                    onClick={() => handleGoalToggle(goal.id)}
                  >
                    {goal.label}
                  </Button>
                )
              })}
            </div>
          )}

          {step !== 'review' ? (
            <div className="mt-4 space-y-3">
              <Textarea
                value={input}
                onChange={(event) => setInput(event.currentTarget.value)}
                placeholder={
                  step === 'displayName'
                    ? 'Ej: Tomi'
                    : step === 'goals'
                      ? 'Ej: quiero mas foco y menos estres'
                      : step === 'activities'
                        ? 'Ej: caminar 10 minutos, tomar agua, ordenar el escritorio'
                        : 'Ej: un episodio, gaming, cafe especial'
                }
                rows={3}
              />
              <div className="flex items-center justify-between gap-3">
                <p className="text-xs text-muted-foreground">
                  {step === 'goals' ? 'Podes escribir objetivos o combinarlos con los chips.' : 'Si no aplica, escribi no.'}
                </p>
                <Button onClick={handleConversationStep} disabled={!canSubmit}>
                  Seguir
                  <ChevronRight className="ml-2 h-4 w-4" />
                </Button>
              </div>
            </div>
          ) : (
            <div className="mt-4 space-y-4">
              <Card className="border-dashed bg-muted/50 p-4">
                <p className="text-sm font-medium text-foreground">Resumen final</p>
                <pre className="mt-3 whitespace-pre-wrap text-sm text-muted-foreground">{buildOnboardingSummary(draft)}</pre>
              </Card>
              <div className="flex items-center justify-between gap-3">
                <p className="text-xs text-muted-foreground">Guardamos lo minimo para crear tu primera experiencia.</p>
                <Button onClick={handleCompleteOnboarding} disabled={isSaving}>
                  {isSaving ? 'Guardando...' : 'Empezar'}
                  <MessageCircle className="ml-2 h-4 w-4" />
                </Button>
              </div>
            </div>
          )}

          {error ? <p className="mt-3 text-sm text-destructive">{error}</p> : null}
        </Card>
      </div>
    </div>
  )
}
