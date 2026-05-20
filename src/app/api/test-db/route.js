import { NextResponse } from 'next/server';
import pool from '../../db';

export async function GET() {
  try {
    const res = await pool.query('SELECT 1 as test');
    return NextResponse.json({ ok: true, result: res.rows });
  } catch (err) {
    return NextResponse.json({ ok: false, error: err.message }, { status: 500 });
  }
}