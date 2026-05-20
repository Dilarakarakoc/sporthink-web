import { Pool } from 'pg';

const pool = new Pool({
  user: 'postgres',
  password: '1234', // Dikkat: Burayı kendi pgAdmin şifrenle değiştir!
  host: 'localhost',
  port: 5432,
  database: 'sporthink_db',
});

export default pool;