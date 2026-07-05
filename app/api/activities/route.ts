import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { getAuthContext } from '@/lib/auth'
import { formatUnlockRule, type RewardUnlockRule } from '@/lib/ai/habitquest-domain-service'

export const dynamic = 'force-dynamic'

export type UserActivityItem = {
  id: string
  name: string
  description: string | null
  category: string
  durationMinutes: number | null
  type: 'positive' | 'treat'
  unlockRuleLabel?: string | null
}

function normalizeUnlockRule(rule: unknown): RewardUnlockRule {
  if (rule && typeof rule === 'object' && 'type' in rule) {
    const candidate = rule as Record<string, unknown>
    if (candidate.type === 'plan_complete') return { type: 'plan_complete' }
    if (candidate.type === 'category_min') {
      return {
        type: 'category_min',
        category: typeof candidate.category === 'string' ? candidate.category : 'Movement',
        count: typeof candidate.count === 'number' ? candidate.count : 1,
      }
    }
  }

  return {
    type: 'min_completions',
    count: rule && typeof rule === 'object' && typeof (rule as Record<string, unknown>).count === 'number'
      ? ((rule as Record<string, number>).count)
      : 3,
  }
}

export async function GET() {
  const auth = await getAuthContext()

  if (!auth.isConfigured) {
    return NextResponse.json({ error: 'Supabase not configured', code: 'supabase_not_configured' }, { status: 503 })
  }

  if (!auth.profile) {
    return NextResponse.json({ error: 'Unauthorized', code: 'unauthorized' }, { status: 401 })
  }

  const client = await createClient()
  const [activitiesResult, rewardsResult] = await Promise.all([
    client
      .from('user_activities')
      .select('id, name, description, category, duration_minutes, points')
      .eq('profile_id', auth.profile.id)
      .eq('status', 'active')
      .order('points', { ascending: false }),
    client
      .from('rewards')
      .select('id, name, description, category, duration_minutes, cost_points, unlock_rule')
      .eq('profile_id', auth.profile.id)
      .eq('status', 'active')
      .order('cost_points', { ascending: false }),
  ])

  if (activitiesResult.error || rewardsResult.error) {
    const message = activitiesResult.error?.message ?? rewardsResult.error?.message
    return NextResponse.json({ error: message, code: 'persistence_error' }, { status: 500 })
  }

  const activities: UserActivityItem[] = [
    ...(activitiesResult.data ?? []).map((row) => ({
      id: row.id,
      name: row.name,
      description: row.description,
      category: row.category,
      durationMinutes: row.duration_minutes,
      type: 'positive' as const,
    })),
    ...(rewardsResult.data ?? []).map((row) => ({
      id: row.id,
      name: row.name,
      description: row.description,
      category: row.category,
      durationMinutes: row.duration_minutes,
      type: 'treat' as const,
      unlockRuleLabel: formatUnlockRule(normalizeUnlockRule(row.unlock_rule)),
    })),
  ]

  return NextResponse.json(activities)
}
