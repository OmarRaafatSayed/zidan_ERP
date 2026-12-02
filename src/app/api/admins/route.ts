import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

/**
 * GET /api/admins ââ List all admins
 */
export async function GET() {
  try {
    const admins = await prisma.admin.findMany({
      orderBy: { createdAt: 'desc' },
    })
    
    // Parse allowedTabs JSON string to array
    const parsed = admins.map(admin => ({
      ...admin,
      allowedTabs: JSON.parse(admin.allowedTabs) as string[],
    }))
    
    return NextResponse.json(parsed)
  } catch (error) {
    console.error('[API ERROR] GET /api/admins', error)
    return NextResponse.json([]) // graceful fallback ââ render empty state
  }
}

/**
 * POST /api/admins ââ Create new admin
 */
export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { username, password, displayName, role, allowedTabs, isActive } = body
    
    // Basic validation
    if (!username || !password || !displayName) {
      return NextResponse.json(
        { error: 'username, password, and displayName are required' },
        { status: 400 }
      )
    }
    
    // Check if username already exists
    const existing = await prisma.admin.findUnique({ where: { username } })
    if (existing) {
      return NextResponse.json(
        { error: 'Username already exists' },
        { status: 409 }
      )
    }
    
    // Create admin
    // NOTE: In production, hash the password with bcrypt
    const admin = await prisma.admin.create({
      data: {
        username,
        password, // TODO: hash in production
        displayName,
        role: role || 'admin',
        allowedTabs: JSON.stringify(allowedTabs || []),
        isActive: isActive !== undefined ? isActive : true,
      },
    })
    
    return NextResponse.json({
      ...admin,
      allowedTabs: JSON.parse(admin.allowedTabs) as string[],
    })
  } catch (error) {
    console.error('[API ERROR] POST /api/admins', error)
    return NextResponse.json({ error: 'Failed to create admin' }, { status: 500 })
  }
}
