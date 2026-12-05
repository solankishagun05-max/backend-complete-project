const mysql = require('mysql2');
require('dotenv').config();

const connection = mysql.createConnection({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    port: process.env.DB_PORT
});

connection.connect((err) => {
    if (err) {
        console.log('Connection failed:', err.message);
        return;
    }

    console.log('MySQL Connected Successfully!');

    connection.query(
        'CREATE DATABASE IF NOT EXISTS travel_booking',
        (err) => {
            if (err) {
                console.log('Database error:', err.message);
                return;
            }

            console.log('Database created successfully!');

            connection.changeUser(
                { database: 'travel_booking' },
                (err) => {
                    if (err) {
                        console.log('Database selection error:', err.message);
                        return;
                    }

                    const sql = `
                        CREATE TABLE IF NOT EXISTS users (
                            id INT PRIMARY KEY AUTO_INCREMENT,
                            name VARCHAR(100) NOT NULL,
                            email VARCHAR(150) UNIQUE NOT NULL,
                            phone VARCHAR(15) NOT NULL,
                            password VARCHAR(255) NOT NULL,
                            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                        )
                    `;

                    connection.query(sql, (err) => {
                        if (err) {
                            console.log('Table error:', err.message);
                        } else {
                            console.log('Users table created successfully!');
                        }
                    });
                }
            );
        }
    );
});

// Export connection
module.exports = connection;
