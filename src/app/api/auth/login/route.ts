import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

/**
 * POST /api/auth/login — Simple login endpoint
 * 
 * NOTE: This is a minimal implementation for demonstration.
 * In production:
 * - Hash passwords with bcrypt
 * - Use secure session tokens (JWT, HTTP-only cookies)
 * - Implement rate limiting
 * - Add CSRF protection
 */
export async function POST(request: Request) {
  try {
    const { username, password } = await request.json()
    
    if (!username || !password) {
      return NextResponse.json(
        { error: 'Username and password required' },
        { status: 400 }
      )
    }
    
    // Find admin by username
    const admin = await prisma.admin.findUnique({
      where: { username },
    })
    
    if (!admin) {
      return NextResponse.json(
        { error: 'Invalid credentials' },
        { status: 401 }
      )
    }
    
    // Check password (plain text for now — hash in production)
    if (admin.password !== password) {
      return NextResponse.json(
        { error: 'Invalid credentials' },
        { status: 401 }
      )
    }
    
    // Check if active
    if (!admin.isActive) {
      return NextResponse.json(
        { error: 'Account is inactive' },
        { status: 403 }
      )
    }
    
    // Return admin data (without password)
    const { password: _pwd, ...adminData } = admin
    
    return NextResponse.json({
      admin: {
        ...adminData,
        allowedTabs: JSON.parse(admin.allowedTabs) as string[],
      },
    })
  } catch (error) {
    console.error('POST /api/auth/login error:', error)
    return NextResponse.json({ error: 'Login failed' }, { status: 500 })
  }
}
