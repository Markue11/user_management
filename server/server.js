const express = require('express');
const mysql = require('mysql2');
const cors = require('cors');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json());

// MySQL Connection
const db = mysql.createConnection({
  host: 'localhost',
  user: 'root',
  password: '', // Default XAMPP password is empty
  database: 'user_management_db'
});

// Connect to MySQL
db.connect((err) => {
  if (err) {
    console.error('Error connecting to MySQL:', err);
    return;
  }
  console.log('Connected to MySQL database');
});

// Routes

// Get all users
app.get('/api/users', (req, res) => {
  const query = 'SELECT * FROM users ORDER BY created_at DESC';
  db.query(query, (err, results) => {
    if (err) {
      console.error('Error fetching users:', err);
      res.status(500).json({ error: 'Internal server error' });
      return;
    }
    res.json(results);
  });
});

// Get all departments
app.get('/api/departments', (req, res) => {
  const query = 'SELECT * FROM departments ORDER BY department_name ASC';
  db.query(query, (err, results) => {
    if (err) {
      console.error('Error fetching departments:', err);
      res.status(500).json({ error: 'Internal server error' });
      return;
    }
    res.json(results);
  });
});

// Get user by ID
app.get('/api/users/:id', (req, res) => {
  const { id } = req.params;
  const query = 'SELECT * FROM users WHERE id = ?';
  db.query(query, [id], (err, results) => {
    if (err) {
      console.error('Error fetching user:', err);
      res.status(500).json({ error: 'Internal server error' });
      return;
    }
    if (results.length === 0) {
      res.status(404).json({ error: 'User not found' });
      return;
    }
    res.json(results[0]);
  });
});

// Bulk create users (must be before the single user POST route)
app.post('/api/users/bulk', (req, res) => {
  const { users } = req.body;
  
  if (!users || !Array.isArray(users) || users.length === 0) {
    res.status(400).json({ error: 'Users array is required' });
    return;
  }

  // Validate each user
  for (let i = 0; i < users.length; i++) {
    const user = users[i];
    if (!user.userId || !user.userName || !user.department) {
      res.status(400).json({ error: `Invalid user data at row ${i + 1}` });
      return;
    }
  }

  // Check for existing User IDs first
  const userIds = users.map(user => user.userId);
  const checkQuery = `SELECT user_id FROM users WHERE user_id IN (${userIds.map(() => '?').join(', ')})`;
  
  db.query(checkQuery, userIds, (err, existingUsers) => {
    if (err) {
      console.error('Error checking existing users:', err);
      res.status(500).json({ error: 'Internal server error' });
      return;
    }

    if (existingUsers.length > 0) {
      const duplicateIds = existingUsers.map(user => user.user_id);
      res.status(400).json({ 
        error: 'One or more User IDs already exist',
        duplicateIds: duplicateIds
      });
      return;
    }

    // Prepare batch insert query
    const values = users.map(user => [user.userId, user.userName, user.department]);
    const placeholders = users.map(() => '(?, ?, ?)').join(', ');
    const query = `INSERT INTO users (user_id, user_name, department) VALUES ${placeholders}`;
    const flatValues = values.flat();

    db.query(query, flatValues, (err, results) => {
      if (err) {
        console.error('Error bulk creating users:', err);
        res.status(500).json({ error: 'Internal server error' });
        return;
      }
      
      res.status(201).json({ 
        message: `Successfully created ${users.length} users`,
        insertedCount: results.affectedRows,
        firstInsertId: results.insertId
      });
    });
  });
});

// Create new user
app.post('/api/users', (req, res) => {
  const { user_id, user_name, department } = req.body;
  
  if (!user_id || !user_name || !department) {
    res.status(400).json({ error: 'All fields are required' });
    return;
  }

  const query = 'INSERT INTO users (user_id, user_name, department) VALUES (?, ?, ?)';
  db.query(query, [user_id, user_name, department], (err, results) => {
    if (err) {
      if (err.code === 'ER_DUP_ENTRY') {
        res.status(400).json({ error: 'User ID already exists' });
        return;
      }
      console.error('Error creating user:', err);
      res.status(500).json({ error: 'Internal server error' });
      return;
    }
    res.status(201).json({ 
      id: results.insertId, 
      user_id, 
      user_name, 
      department,
      message: 'User created successfully' 
    });
  });
});

// Update user
app.put('/api/users/:id', (req, res) => {
  const { id } = req.params;
  const { user_id, user_name, department } = req.body;
  
  if (!user_id || !user_name || !department) {
    res.status(400).json({ error: 'All fields are required' });
    return;
  }

  const query = 'UPDATE users SET user_id = ?, user_name = ?, department = ? WHERE id = ?';
  db.query(query, [user_id, user_name, department, id], (err, results) => {
    if (err) {
      if (err.code === 'ER_DUP_ENTRY') {
        res.status(400).json({ error: 'User ID already exists' });
        return;
      }
      console.error('Error updating user:', err);
      res.status(500).json({ error: 'Internal server error' });
      return;
    }
    if (results.affectedRows === 0) {
      res.status(404).json({ error: 'User not found' });
      return;
    }
    res.json({ message: 'User updated successfully' });
  });
});

// Delete user
app.delete('/api/users/:id', (req, res) => {
  const { id } = req.params;
  const query = 'DELETE FROM users WHERE id = ?';
  db.query(query, [id], (err, results) => {
    if (err) {
      console.error('Error deleting user:', err);
      res.status(500).json({ error: 'Internal server error' });
      return;
    }
    if (results.affectedRows === 0) {
      res.status(404).json({ error: 'User not found' });
      return;
    }
    res.json({ message: 'User deleted successfully' });
  });
});

// Filter users by department
app.get('/api/users/department/:department', (req, res) => {
  const { department } = req.params;
  const query = 'SELECT * FROM users WHERE department = ? ORDER BY created_at DESC';
  db.query(query, [department], (err, results) => {
    if (err) {
      console.error('Error filtering users by department:', err);
      res.status(500).json({ error: 'Internal server error' });
      return;
    }
    res.json(results);
  });
});

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
