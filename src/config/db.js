const mysql = require('mysql2');
require('dotenv').config();



const db = mysql.createPool({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '1234',
    database: process.env.DB_NAME || 'travel_booking',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

// Test database connection
db.getConnection((err, connection) => {
    if (err) {
        console.error('MySQL Connection Failed:', err.message);
        return;
    }

    console.log('MySQL Database Connected Successfully!');
    connection.release();
});

module.exports = db;
