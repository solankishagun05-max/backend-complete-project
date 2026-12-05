const express = require('express');
const cors = require('cors');
require('dotenv').config();

const db = require('./config/db');

const userRoutes = require('./routes/userroots');
const tripRoutes = require('./routes/triproutes');

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Health Check API
app.get('/api/health', (req, res) => {
    res.status(200).json({
        success: true,
        message: 'Travel Booking Backend is running!',
        status: 'OK'
    });
});


const bookingRoutes = require('./routes/bookingRoutes');

app.use('/api', bookingRoutes);

// User routes
app.use('/api/users', userRoutes);

// Trip routes
app.use('/api/trips', tripRoutes);

// Start Server
const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});