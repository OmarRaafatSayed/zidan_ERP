import { NextResponse } from 'next/server'

export async function GET() {
  const url = process.env.DATABASE_URL ?? ''
  return NextResponse.json({
    starts_with: url.substring(0, 20),
    length: url.length,
    is_empty: url === '',
  })
}
