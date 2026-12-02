import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

/**
 * GET /api/admins/:id ââ Get single admin
 */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const admin = await prisma.admin.findUnique({
      where: { id: parseInt(id) },
    })
    
    if (!admin) {
      return NextResponse.json({ error: 'Admin not found' }, { status: 404 })
    }
    
    return NextResponse.json({
      ...admin,
      allowedTabs: JSON.parse(admin.allowedTabs) as string[],
    })
  } catch (error) {
    console.error('[API ERROR] GET /api/admins/:id', error)
    return NextResponse.json({ error: 'Failed to fetch admin' }, { status: 500 })
  }
}

/**
 * PATCH /api/admins/:id ââ Update admin
 */
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const body = await request.json()
    const { displayName, role, allowedTabs, isActive, password } = body
    
    const updateData: Record<string, unknown> = {}
    if (displayName !== undefined) updateData.displayName = displayName
    if (role !== undefined) updateData.role = role
    if (allowedTabs !== undefined) updateData.allowedTabs = JSON.stringify(allowedTabs)
    if (isActive !== undefined) updateData.isActive = isActive
    if (password) updateData.password = password // TODO: hash in production
    
    const admin = await prisma.admin.update({
      where: { id: parseInt(id) },
      data: updateData,
    })
    
    return NextResponse.json({
      ...admin,
      allowedTabs: JSON.parse(admin.allowedTabs) as string[],
    })
  } catch (error) {
    console.error('[API ERROR] PATCH /api/admins/:id', error)
    return NextResponse.json({ error: 'Failed to update admin' }, { status: 500 })
  }
}

/**
 * DELETE /api/admins/:id ââ Delete admin
 */
export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    await prisma.admin.delete({
      where: { id: parseInt(id) },
    })
    
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('[API ERROR] DELETE /api/admins/:id', error)
    return NextResponse.json({ error: 'Failed to delete admin' }, { status: 500 })
  }
}
