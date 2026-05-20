const { Pool } = require('pg');
const pool = new Pool({ user:'postgres', password:'1234', host:'localhost', port:5432, database:'sporthink_db' });

async function check() {
  // Bozüyük'te stok olan kaç farklı ürün var?
  const r1 = await pool.query(`
    SELECT COUNT(DISTINCT b.urun_id)
    FROM stoklar s
    JOIN magazalar m ON m.id = s.magaza_id
    JOIN barkodlar b ON b.id = s.barkod_id
    WHERE m.magaza_adi ILIKE '%boz%' AND s.miktar > 0
  `);

  // Bozüyük'te stok olan ve urunler tablosunda da olan kaç ürün?
  const r2 = await pool.query(`
    SELECT COUNT(DISTINCT u.id)
    FROM stoklar s
    JOIN magazalar m ON m.id = s.magaza_id
    JOIN barkodlar b ON b.id = s.barkod_id
    JOIN urunler u ON u.id = b.urun_id
    WHERE m.magaza_adi ILIKE '%boz%' AND s.miktar > 0
  `);

  // urun_grubu = Ceket olan ve Bozüyük'te stoğu olan ürünler
  const r3 = await pool.query(`
    SELECT COUNT(DISTINCT u.id)
    FROM stoklar s
    JOIN magazalar m ON m.id = s.magaza_id
    JOIN barkodlar b ON b.id = s.barkod_id
    JOIN urunler u ON u.id = b.urun_id
    WHERE m.magaza_adi ILIKE '%boz%' AND s.miktar > 0 AND u.urun_grubu ILIKE '%Ceket%'
  `);

  // urunler tablosundaki urun_grubu değerleri
  const r4 = await pool.query(`
    SELECT DISTINCT urun_grubu FROM urunler ORDER BY urun_grubu LIMIT 20
  `);

  // Bozüyük'teki örnek ürünler
  const r5 = await pool.query(`
    SELECT DISTINCT u.stok_kodu, u.stok_adi, u.urun_grubu, u.anagrup
    FROM stoklar s
    JOIN magazalar m ON m.id = s.magaza_id
    JOIN barkodlar b ON b.id = s.barkod_id
    JOIN urunler u ON u.id = b.urun_id
    WHERE m.magaza_adi ILIKE '%boz%' AND s.miktar > 0
    LIMIT 10
  `);

  console.log('Bozüyük stok olan farklı ürün (barkod bazlı):', r1.rows[0].count);
  console.log('Bozüyük stok olan farklı ürün (urunler bazlı):', r2.rows[0].count);
  console.log('Bozüyük Ceket ürün sayısı:', r3.rows[0].count);
  console.log('\nurun_grubu değerleri:', r4.rows.map(r => r.urun_grubu));
  console.log('\nBozüyük örnek ürünler:');
  r5.rows.forEach(r => console.log(' -', r.stok_kodu, '|', r.urun_grubu, '|', r.stok_adi?.substring(0,40)));

  await pool.end();
}
check().catch(console.error);
