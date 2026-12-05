const bcrypt = require('bcrypt');
const db = require('../config/db');

const EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
const SALT_ROUNDS = 10;

// 1. Create User
exports.createUser = async (req, res) => {
    try {
        let { name, email, phone, password } = req.body || {};

        name = typeof name === 'string' ? name.trim() : '';
        email = typeof email === 'string' ? email.trim().toLowerCase() : '';
        phone = typeof phone === 'string' ? phone.trim() : '';

        if (!name || !email || !phone || typeof password !== 'string' || password.length < 6) {
            return res.status(400).json({
                success: false,
                message: 'Name, email, phone, and a password (at least 6 characters) are required'
            });
        }

        if (!EMAIL_REGEX.test(email)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid email format'
            });
        }

        const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);
        const sql = 'INSERT INTO users (name, email, phone, password) VALUES (?, ?, ?, ?)';

        db.query(sql, [name, email, phone, hashedPassword], (err, result) => {
            if (err) {
                if (err.code === 'ER_DUP_ENTRY') {
                    return res.status(409).json({
                        success: false,
                        message: 'Email already exists'
                    });
                }
                return res.status(500).json({
                    success: false,
                    message: 'Failed to create user'
                });
            }

            return res.status(201).json({
                success: true,
                message: 'User created successfully',
                userId: result.insertId
            });
        });
    } catch (err) {
        return res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
};

// 2. Get All Users
exports.getAllUsers = (req, res) => {
    const sql = 'SELECT id, name, email, phone, created_at FROM users';

    db.query(sql, (err, result) => {
        if (err) {
            return res.status(500).json({
                success: false,
                message: 'Failed to fetch users'
            });
        }
        return res.status(200).json({
            success: true,
            data: result
        });
    });
};

// 3. Get User By ID
exports.getUserById = (req, res) => {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({
            success: false,
            message: 'Invalid user ID'
        });
    }

    db.query(
        'SELECT id, name, email, phone, created_at FROM users WHERE id = ?',
        [id],
        (err, result) => {
            if (err) {
                return res.status(500).json({
                    success: false,
                    message: 'Failed to fetch user'
                });
            }
            if (result.length === 0) {
                return res.status(404).json({
                    success: false,
                    message: 'User not found'
                });
            }
            return res.status(200).json({
                success: true,
                data: result[0]
            });
        }
    );
};

// 4. Update User (supports partial updates safely)
exports.updateUser = async (req, res) => {
    try {
        const id = Number(req.params.id);
        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({
                success: false,
                message: 'Invalid user ID'
            });
        }

        const { name, email, phone, password } = req.body || {};
        const fields = [];
        const values = [];

        if (name !== undefined) {
            const trimmedName = String(name).trim();
            if (!trimmedName) {
                return res.status(400).json({ success: false, message: 'Name cannot be empty' });
            }
            fields.push('name = ?');
            values.push(trimmedName);
        }

        if (email !== undefined) {
            const normalizedEmail = String(email).trim().toLowerCase();
            if (!EMAIL_REGEX.test(normalizedEmail)) {
                return res.status(400).json({ success: false, message: 'Invalid email format' });
            }
            fields.push('email = ?');
            values.push(normalizedEmail);
        }

        if (phone !== undefined) {
            const trimmedPhone = String(phone).trim();
            if (!trimmedPhone) {
                return res.status(400).json({ success: false, message: 'Phone cannot be empty' });
            }
            fields.push('phone = ?');
            values.push(trimmedPhone);
        }

        if (password !== undefined) {
            if (typeof password !== 'string' || password.length < 6) {
                return res.status(400).json({
                    success: false,
                    message: 'Password must be at least 6 characters'
                });
            }
            const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);
            fields.push('password = ?');
            values.push(hashedPassword);
        }

        if (fields.length === 0) {
            return res.status(400).json({
                success: false,
                message: 'At least one field must be provided to update'
            });
        }

        values.push(id);
        const sql = `UPDATE users SET ${fields.join(', ')} WHERE id = ?`;

        db.query(sql, values, (err, result) => {
            if (err) {
                if (err.code === 'ER_DUP_ENTRY') {
                    return res.status(409).json({
                        success: false,
                        message: 'Email already exists'
                    });
                }
                return res.status(500).json({
                    success: false,
                    message: 'Failed to update user'
                });
            }

            if (result.affectedRows === 0) {
                return res.status(404).json({
                    success: false,
                    message: 'User not found'
                });
            }

            return res.status(200).json({
                success: true,
                message: 'User updated successfully'
            });
        });
    } catch (err) {
        return res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
};

// 5. Delete User
exports.deleteUser = (req, res) => {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({
            success: false,
            message: 'Invalid user ID'
        });
    }

    db.query(
        'DELETE FROM users WHERE id = ?',
        [id],
        (err, result) => {
            if (err) {
                return res.status(500).json({
                    success: false,
                    message: 'Failed to delete user'
                });
            }
            if (result.affectedRows === 0) {
                return res.status(404).json({
                    success: false,
                    message: 'User not found'
                });
            }
            return res.status(200).json({
                success: true,
                message: 'User deleted successfully'
            });
        }
    );
};