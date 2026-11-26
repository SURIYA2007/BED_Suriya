require('dotenv').config();

const sql = require('mssql');
const dbConfig = require('./dbConfig');
const express = require('express');

const app = express();
app.use(express.json());

app.get('/', (req, res) => {
  res.status(200).json({ message: 'Bookcat API is running' });
});

// GET all authors
app.get('/authors', async (req, res) => {
  let pool;
  try {
    pool = await sql.connect(dbConfig);
    const result = await pool.request().query('SELECT AuthorID, Name FROM Author');
    res.status(200).json(result.recordset);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Database error' });
  } finally {
    if (pool) await pool.close();
  }
});

// GET one author
app.get('/authors/:id', async (req, res) => {
  const authorId = Number(req.params.id);
  if (!Number.isInteger(authorId)) {
    return res.status(400).json({ error: 'Invalid author id' });
  }

  let pool;
  try {
    pool = await sql.connect(dbConfig);
    const result = await pool.request()
      .input('id', sql.SmallInt, authorId)
      .query('SELECT AuthorID, Name FROM Author WHERE AuthorID = @id');
    if (result.recordset.length === 0) {
      return res.status(404).json({ error: 'Not found' });
    }
    return res.status(200).json(result.recordset[0]);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Database error' });
  } finally {
    if (pool) await pool.close();
  }
});

// POST a new author
app.post('/authors', async (req, res) => {
  const authorId = Number(req.body?.id);
  const name = req.body?.name;
  if (!Number.isInteger(authorId) || typeof name !== 'string' || !name.trim() || name.trim().length > 50) {
    return res.status(400).json({ error: 'A numeric id and a name of 1 to 50 characters are required' });
  }

  let pool;
  try {
    pool = await sql.connect(dbConfig);
    const result = await pool.request()
      .input('id', sql.SmallInt, authorId)
      .input('name', sql.VarChar(50), name.trim())
      .query('INSERT INTO Author (AuthorID, Name) OUTPUT INSERTED.* VALUES (@id, @name)');
    return res.status(201).json(result.recordset[0]);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Database error' });
  } finally {
    if (pool) await pool.close();
  }
});

// PUT: change an author's name
app.put('/authors/:id', async (req, res) => {
  const authorId = Number(req.params.id);
  const name = req.body?.name;
  if (!Number.isInteger(authorId)) {
    return res.status(400).json({ error: 'Invalid author id' });
  }
  if (typeof name !== 'string' || !name.trim() || name.trim().length > 50) {
    return res.status(400).json({ error: 'A name of 1 to 50 characters is required' });
  }

  let pool;
  try {
    pool = await sql.connect(dbConfig);
    const result = await pool.request()
      .input('id', sql.SmallInt, authorId)
      .input('name', sql.VarChar(50), name.trim())
      .query('UPDATE Author SET Name = @name OUTPUT INSERTED.* WHERE AuthorID = @id');
    if (result.rowsAffected[0] === 0) {
      return res.status(404).json({ error: 'Not found' });
    }
    return res.status(200).json(result.recordset[0]);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Database error' });
  } finally {
    if (pool) await pool.close();
  }
});

// DELETE an author
app.delete('/authors/:id', async (req, res) => {
  const authorId = Number(req.params.id);
  if (!Number.isInteger(authorId)) {
    return res.status(400).json({ error: 'Invalid author id' });
  }

  let pool;
  try {
    pool = await sql.connect(dbConfig);
    const result = await pool.request()
      .input('id', sql.SmallInt, authorId)
      .query('DELETE FROM Author WHERE AuthorID = @id');
    if (result.rowsAffected[0] === 0) {
      return res.status(404).json({ error: 'Not found' });
    }
    return res.status(204).send();
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Database error' });
  } finally {
    if (pool) await pool.close();
  }
});



const port = process.env.PORT || 3000;
app.listen(port, () => {
  console.log(`Listening on port ${port}`);
});
