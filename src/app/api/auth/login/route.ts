import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function POST(request: Request) {
  try {
    const { username, password } = await request.json()

    if (!username || !password) {
      return NextResponse.json(
        { error: 'Username and password required' },
        { status: 400 }
      )
    }

    const admin = await prisma.admin.findUnique({ where: { username } })

    if (!admin || admin.password !== password) {
      return NextResponse.json({ error: 'Invalid credentials' }, { status: 401 })
    }

    if (!admin.isActive) {
      return NextResponse.json({ error: 'Account is inactive' }, { status: 403 })
    }

    const { password: _pwd, ...adminData } = admin

    return NextResponse.json({
      admin: {
        ...adminData,
        allowedTabs: JSON.parse(admin.allowedTabs) as string[],
      },
    })
  } catch (error) {
    // Log the real error server-side so it appears in Vercel/dev logs
    const msg = error instanceof Error ? error.message : String(error)
    console.error('[POST /api/auth/login]', msg)
    return NextResponse.json(
      { error: 'Login failed', detail: msg },
      { status: 500 }
    )
  }
}
