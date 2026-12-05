
const db = require('../config/db');

// 1. CREATE BOOKING
exports.createBooking = (req, res) => {
    const { user_id: userId, trip_id: tripId, seats_booked: seats } = req.body || {};

    if (
        !Number.isInteger(Number(userId)) || Number(userId) <= 0 ||
        !Number.isInteger(Number(tripId)) || Number(tripId) <= 0 ||
        !Number.isInteger(Number(seats)) || Number(seats) <= 0
    ) {
        return res.status(400).json({
            message: 'user_id, trip_id, and seats_booked must be positive integers'
        });
    }

    // Get a dedicated connection so the availability check and seat update
    // happen atomically.
    db.getConnection((err, connection) => {

        if (err) {
            return res.status(500).json({
                message: 'Database connection error'
            });
        }

        // Step 3: Start transaction
        connection.beginTransaction((err) => {

            if (err) {
                connection.release();
                return res.status(500).json({
                    message: 'Transaction could not start'
                });
            }

            const rollback = (statusCode, message) => {
                connection.rollback(() => {
                    connection.release();
                    return res.status(statusCode).json({ message });
                });
            };

            // Check whether the user exists.
            connection.query(
                'SELECT id FROM users WHERE id = ?',
                [userId],
                (err, users) => {

                    if (err) {
                        return rollback(500, 'Database error');
                    }

                    if (users.length === 0) {
                        return rollback(404, 'User not found');
                    }

                    // Lock the trip row to prevent concurrent bookings from
                    // reserving the same remaining seats.
                    connection.query(
                        'SELECT * FROM trips WHERE id = ? FOR UPDATE',
                        [tripId],
                        (err, trips) => {

                            if (err) {
                                return rollback(500, 'Database error');
                            }

                            if (trips.length === 0) {
                                return rollback(404, 'Trip not found');
                            }

                            const trip = trips[0];
                            const tripStatus = String(trip.status || '')
                                .trim()
                                .toLowerCase();

                            if (tripStatus !== 'scheduled') {
                                return rollback(
                                    400,
                                    `Trip is not available. Current status: ${trip.status}`
                                );
                            }

                            if (trip.available_seats < seats) {
                                return rollback(
                                    400,
                                    'Not enough seats available'
                                );
                            }

                            // Step 6: Calculate amount on backend
                            const totalAmount =
                                Number(trip.price) * seats;

                            // Step 7: Insert booking
                            const insertSql = `
                                INSERT INTO bookings
                                (user_id, trip_id, seats_booked,
                                 total_amount, status)
                                VALUES (?, ?, ?, ?, 'Confirmed')
                            `;

                            connection.query(
                                insertSql,
                                [userId, tripId, seats, totalAmount],
                                (err, result) => {

                                    if (err) {
                                        return rollback(
                                            500,
                                            'Booking creation failed'
                                        );
                                    }

                                    // Step 8: Reduce available seats
                                    connection.query(
                                        `UPDATE trips
                                         SET available_seats =
                                         available_seats - ?
                                         WHERE id = ?`,
                                        [seats, tripId],
                                        (err) => {

                                            if (err) {
                                                return rollback(
                                                    500,
                                                    'Seat update failed'
                                                );
                                            }

                                            // Step 9: Commit transaction
                                            connection.commit((err) => {

                                                if (err) {
                                                    return rollback(
                                                        500,
                                                        'Booking transaction failed'
                                                    );
                                                }

                                                connection.release();

                                                return res.status(201).json({
                                                    message: 'Booking created successfully',
                                                    booking_id: result.insertId,
                                                    user_id: userId,
                                                    trip_id: tripId,
                                                    seats_booked: seats,
                                                    total_amount: totalAmount,
                                                    status: 'Confirmed'
                                                });
                                            });
                                        }
                                    );
                                }
                            );
                        }
                    );
                }
            );
        });
    });
};
// getuser booking 
exports.getUserBookings = (req, res) => {
    const userId = req.params.userId;

    const sql = `
        SELECT
            b.id AS booking_id,
            b.user_id,
            b.trip_id,
            b.seats_booked,
            b.total_amount,
            b.status AS booking_status,
            b.created_at,
            t.source,
            t.destination,
            t.departure_time,
            t.arrival_time,
            t.price
        FROM bookings b
        JOIN trips t ON b.trip_id = t.id
        WHERE b.user_id = ?
        ORDER BY b.created_at DESC
    `;

    db.query(sql, [userId], (err, results) => {
        if (err) {
            console.error('Error fetching user bookings:', err);
            return res.status(500).json({
                message: 'Error fetching bookings'
            });
        }

        if (results.length === 0) {
            return res.status(404).json({
                message: 'No bookings found for this user'
            });
        }

        res.status(200).json({
            message: 'User bookings fetched successfully',
            bookings: results
        });
    });
};
//get booking details by id 

exports.getBookingById = (req, res) => {

    const { id } = req.params;

    if (!/^[1-9]\d*$/.test(id)) {
        return res.status(400).json({
            message: 'Invalid booking ID'
        });
    }

    const sql = `
        SELECT
            b.*,
            t.source,
            t.destination,
            t.departure_time,
            t.arrival_time,
            t.price,
            u.name,
            u.email
        FROM bookings b
        JOIN trips t ON b.trip_id = t.id
        JOIN users u ON b.user_id = u.id
        WHERE b.id = ?
    `;

    db.query(sql, [id], (err, results) => {

        if (err) {
            return res.status(500).json({
                message: 'Database error',
                error: err.message
            });
        }

        if (results.length === 0) {
            return res.status(404).json({
                message: 'Booking not found'
            });
        }

        res.status(200).json({
            message: 'Booking details fetched successfully',
            booking: results[0]
        });
    });
};
//cancel booking 

exports.cancelBooking = (req, res) => {

    const { id } = req.params;

    if (!/^[1-9]\d*$/.test(id)) {
        return res.status(400).json({
            message: 'Invalid booking ID'
        });
    }

    db.getConnection((err, connection) => {

        if (err) {
            return res.status(500).json({
                message: 'Database connection error'
            });
        }

        connection.beginTransaction((err) => {

            if (err) {
                connection.release();
                return res.status(500).json({
                    message: 'Transaction could not start'
                });
            }

            const rollback = (code, message) => {
                connection.rollback(() => {
                    connection.release();
                    return res.status(code).json({ message });
                });
            };

            // Step 1: Find and lock booking
            connection.query(
                'SELECT * FROM bookings WHERE id = ? FOR UPDATE',
                [id],
                (err, bookings) => {

                    if (err) {
                        return rollback(500, 'Database error');
                    }

                    if (bookings.length === 0) {
                        return rollback(404, 'Booking not found');
                    }

                    const booking = bookings[0];

                    // Step 2: Check booking status
                    if (booking.status === 'Cancelled') {
                        return rollback(
                            400,
                            'Booking is already cancelled'
                        );
                    }

                    // Step 3: Lock trip row
                    connection.query(
                        'SELECT id FROM trips WHERE id = ? FOR UPDATE',
                        [booking.trip_id],
                        (err, trips) => {

                            if (err) {
                                return rollback(500, 'Database error');
                            }

                            if (trips.length === 0) {
                                return rollback(404, 'Trip not found');
                            }

                            // Step 4: Restore available seats
                            connection.query(
                                `UPDATE trips
                                 SET available_seats =
                                 available_seats + ?
                                 WHERE id = ?`,
                                [booking.seats_booked, booking.trip_id],
                                (err) => {

                                    if (err) {
                                        return rollback(
                                            500,
                                            'Failed to restore seats'
                                        );
                                    }

                                    // Step 5: Update booking status
                                    connection.query(
                                        `UPDATE bookings
                                         SET status = 'Cancelled'
                                         WHERE id = ?`,
                                        [id],
                                        (err) => {

                                            if (err) {
                                                return rollback(
                                                    500,
                                                    'Failed to cancel booking'
                                                );
                                            }

                                            // Step 6: Commit
                                            connection.commit((err) => {

                                                if (err) {
                                                    return rollback(
                                                        500,
                                                        'Cancellation failed'
                                                    );
                                                }

                                                connection.release();

                                                return res.status(200).json({
                                                    message: 'Booking cancelled successfully',
                                                    booking_id: Number(id),
                                                    restored_seats: booking.seats_booked,
                                                    status: 'Cancelled'
                                                });
                                            });
                                        }
                                    );
                                }
                            );
                        }
                    );
                }
            );
        });
    });
};
