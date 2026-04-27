import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

export async function GET(request) {
  const { searchParams, origin } = new URL(request.url)
  const code = searchParams.get('code')
  const next = searchParams.get('next') ?? '/shipments'

  if (code) {
    const supabase = createClient()
    const { data, error } = await supabase.auth.exchangeCodeForSession(code)

    if (!error && data.user) {
      // Upsert profile for OAuth users
      await supabase.from('profiles').upsert({
        id: data.user.id,
        full_name: data.user.user_metadata?.full_name || data.user.email,
        company: data.user.user_metadata?.company || null,
        avatar_url: data.user.user_metadata?.avatar_url || null,
        role: 'client',
      }, { onConflict: 'id', ignoreDuplicates: true })

      // Determine redirect by role
      const { data: profile } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', data.user.id)
        .single()

      const role = profile?.role
      const redirect = role === 'admin' || role === 'superadmin'
        ? `${origin}/admin/dashboard`
        : `${origin}${next}`

      return NextResponse.redirect(redirect)
    }
  }

  return NextResponse.redirect(`${origin}/login?error=auth_failed`)
}
