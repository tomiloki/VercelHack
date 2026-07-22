import type { UIMessage } from 'ai'
import type { GenerateDailyPlanData, LogCheckInData, TodaySummaryData } from '@/lib/ai/habitquest-domain-service'

export function extractLatestUserText(messages: UIMessage[]) {
  const latestUserMessage = [...messages].reverse().find((message) => message.role === 'user')

  if (!latestUserMessage) {
    return ''
  }

  return latestUserMessage.parts
    .filter((part): part is Extract<(typeof latestUserMessage.parts)[number], { type: 'text' }> => part.type === 'text')
    .map((part) => part.text)
    .join('\n')
    .trim()
}

export function isPlanRequest(text: string) {
  return /\b(plan|planific|acciones|organiza|organizar|hoy)\b/i.test(text)
}

export function isCheckInRequest(text: string) {
  return /\b(cansad|agotad|sin energia|poca energia|estres|abrumad|ansios|sin tiempo|poco tiempo|apurad|no llego|check-?in)\b/i.test(text)
}

export function isSummaryRequest(text: string) {
  return /\b(resumen|progreso|estado|balance|permisos|recompensas)\b/i.test(text)
}

function formatPlanItem(item: GenerateDailyPlanData['items'][number] | LogCheckInData['adaptedPlanItems'][number]) {
  return `${item.position}. **${item.title}**${item.durationMinutes ? ` - ${item.durationMinutes} min` : ''}${
    item.rationale ? `\n   - ${item.rationale}` : ''
  }`
}

export function formatDailyPlanMarkdown(plan: GenerateDailyPlanData) {
  const items = plan.items.length ? plan.items.map(formatPlanItem).join('\n') : '- Todavia no hay acciones cargadas para ese plan.'

  return `## Plan de hoy\n\n${plan.agentSummary ?? 'Te propongo un plan corto y concreto para hoy.'}\n\n${items}`
}

export function formatCheckInMarkdown(checkIn: LogCheckInData) {
  if (checkIn.adaptationApplied && checkIn.adaptedPlanItems.length) {
    const items = checkIn.adaptedPlanItems.map(formatPlanItem).join('\n')

    return `## Ajuste del plan\n\n${checkIn.adaptationSummary ?? 'Ya ajuste tu plan para que siga siendo realista hoy.'}\n\n${items}`
  }

  return `## Check-in guardado\n\nRegistre tu estado con intencion **${checkIn.intent}**.${
    checkIn.planStatus ? ` El plan quedo en estado **${checkIn.planStatus}**.` : ''
  }`
}

export function formatTodaySummaryMarkdown(summary: TodaySummaryData) {
  const planStatus = summary.planStatus ?? 'sin plan activo'

  return `## Resumen de hoy\n\n- **Estado del plan:** ${planStatus}\n- **Acciones completas:** ${summary.completedItemsCount}\n- **Acciones pendientes:** ${summary.pendingItemsCount}\n- **Permisos conscientes desbloqueados:** ${summary.unlockedRewardsCount}${
    summary.recentCheckIn ? `\n- **Ultimo check-in:** ${summary.recentCheckIn.message}` : ''
  }`
}

export function formatGenericCoachMarkdown(text: string) {
  const focusLine = text ? `Tome esto como foco: _${text}_.` : 'Todavia no me diste contexto concreto.'

  return `## Proximo paso\n\n${focusLine}\n\n1. Elegi una accion chica que puedas hacer hoy.\n2. Hacela en 10-15 minutos maximo.\n3. Volve y contame si queres ajustar el plan.`
}
