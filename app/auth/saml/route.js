import { NextResponse } from 'next/server'

// SAML SSO login initiation
// Redirects to the configured SAML Identity Provider login URL
export async function GET() {
  const samlEntryPoint = process.env.SAML_ENTRY_POINT
  const samlIssuer     = process.env.SAML_ISSUER || 'banguissa-cargo'

  if (!samlEntryPoint) {
    return NextResponse.json({ error: 'SAML not configured' }, { status: 503 })
  }

  const params = new URLSearchParams({
    SAMLRequest: Buffer.from(`<samlp:AuthnRequest xmlns:samlp="urn:oasis:names:tc:SAML:2.0:protocol" ID="_${Date.now()}" Version="2.0" IssueInstant="${new Date().toISOString()}" Destination="${samlEntryPoint}"><saml:Issuer xmlns:saml="urn:oasis:names:tc:SAML:2.0:assertion">${samlIssuer}</saml:Issuer></samlp:AuthnRequest>`).toString('base64'),
  })

  return NextResponse.redirect(`${samlEntryPoint}?${params.toString()}`)
}
