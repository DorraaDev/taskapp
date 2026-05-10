const express = require('express')
const cors = require('cors')
const { Pool } = require('pg')

const app = express()
app.use(cors())
app.use(express.json())

const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASS || 'pass',
  database: process.env.DB_NAME || 'taskdb',
  port: 5432
})

app.get('/tasks', async (req, res) => {
  const result = await pool.query('SELECT * FROM tasks')
  res.json(result.rows)
})

app.post('/tasks', async (req, res) => {
  const { title } = req.body
  const result = await pool.query(
    'INSERT INTO tasks (title) VALUES ($1) RETURNING *',
    [title]
  )
  res.json(result.rows[0])
})

app.delete('/tasks/:id', async (req, res) => {
  await pool.query('DELETE FROM tasks WHERE id = $1', [req.params.id])
  res.json({ message: 'deleted' })
})

// wait for table to be created THEN start server
async function start() {
  let retries = 5
  while (retries > 0) {
    try {
      await pool.query(`
        CREATE TABLE IF NOT EXISTS tasks (
          id SERIAL PRIMARY KEY,
          title VARCHAR(100),
          done BOOLEAN DEFAULT false
        )
      `)
      console.log('Database ready ✅')
      break
    } catch (err) {
      retries--
      console.log(`Database not ready, retrying... (${retries} left)`)
      await new Promise(res => setTimeout(res, 3000))
    }
  }
  app.listen(3000, () => console.log('Backend running on port 3000 ✅'))
}

start()
