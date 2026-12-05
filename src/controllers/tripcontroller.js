
// 1.create trip 
const db = require('../config/db');

exports.createTrip = (req, res) => {

    const {
        source,
        destination,
        departure_time,
        arrival_time,
        price,
        total_seats,
        available_seats,
        status
    } = req.body || {};

    // Validation
    if (
        !source ||
        !destination ||
        !departure_time ||
        !arrival_time ||
        price === undefined ||
        total_seats === undefined ||
        available_seats === undefined
    ) {
        return res.status(400).json({
            message: "All required fields must be provided"
        });
    }

    if (
        !Number.isFinite(Number(price)) ||
        Number(price) <= 0 ||
        !Number.isInteger(Number(total_seats)) ||
        !Number.isInteger(Number(available_seats)) ||
        Number(total_seats) <= 0 ||
        Number(available_seats) < 0 ||
        Number(available_seats) > Number(total_seats)
    ) {
        return res.status(400).json({
            message: "Invalid price or seat values"
        });
    }

    // Status validation
    const tripstatus = status || 'Scheduled';

    if (!['Scheduled', 'Cancelled', 'Completed'].includes(tripstatus)) {
        return res.status(400).json({
            message: "Invalid trip status"
        });
    }

    const sql = `
        INSERT INTO trips
        (source, destination, departure_time, arrival_time,
         price, total_seats, available_seats, status)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `;

    const values = [
        source,
        destination,
        departure_time,
        arrival_time,
        Number(price),
        Number(total_seats),
        Number(available_seats),
        tripstatus
    ];

    db.query(sql, values, (err, result) => {

        if (err) {
            console.log("MYSQL ERROR:", err);

            return res.status(500).json({
                message: "Database error",
                error: err.message
            });
        }

        return res.status(201).json({
            message: "Trip created successfully",
            tripId: result.insertId
        });
    });
};



// 2. GET ALL TRIPS + SEARCH AND FILTER
exports.getAllTrips = (req, res) => {

    let sql = "SELECT * FROM trips WHERE 1=1";
    const values = [];

    const { source, destination, date } = req.query;

    if (source) {
        sql += " AND source = ?";
        values.push(source);
    }

    if (destination) {
        sql += " AND destination = ?";
        values.push(destination);
    }

    if (date) {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
            return res.status(400).json({
                message: "Date must be in YYYY-MM-DD format"
            });
        }

        sql += " AND DATE(departure_time) = ?";
        values.push(date);
    }

    db.query(sql, values, (err, result) => {
        if (err) {
            return res.status(500).json({
                message: "Database error",
                error: err.message
            });
        }

        res.status(200).json({
            count: result.length,
            trips: result
        });
    });
};


// 3. GET TRIP BY ID
exports.getTripById = (req, res) => {

    const { id } = req.params;

    if (!/^[1-9]\d*$/.test(id)) {
        return res.status(400).json({
            message: "Invalid trip ID"
        });
    }

    const sql = "SELECT * FROM trips WHERE id = ?";

    db.query(sql, [id], (err, result) => {

        if (err) {
            return res.status(500).json({
                message: "Database error"
            });
        }

        if (result.length === 0) {
            return res.status(404).json({
                message: "Trip not found"
            });
        }

        res.status(200).json(result[0]);
    });
};


// 4. UPDATE TRIP
exports.updateTrip = (req, res) => {

    const { id } = req.params;

    const {
        source,
        destination,
        departure_time,
        arrival_time,
        price,
        total_seats,
        available_seats,
        status
    } = req.body || {};

    if (!/^[1-9]\d*$/.test(id)) {
        return res.status(400).json({
            message: "Invalid trip ID"
        });
    }

    if (
        !source || !destination ||
        !departure_time || !arrival_time ||
        price === undefined ||
        total_seats === undefined ||
        available_seats === undefined ||
        status === undefined
    ) {
        return res.status(400).json({
            message: "All fields are required for update"
        });
    }

    if (
        !Number.isFinite(Number(price)) ||
        Number(price) <= 0 ||
        !Number.isInteger(Number(total_seats)) ||
        !Number.isInteger(Number(available_seats)) ||
        Number(total_seats) < 0 ||
        Number(available_seats) < 0 ||
        Number(available_seats) > Number(total_seats) ||
        !['Scheduled', 'Cancelled', 'Complete'].includes(status)
    ) {
        return res.status(400).json({
            message: "Invalid trip details"
        });
    }

    const sql = `
        UPDATE trips SET
        source = ?,
        destination = ?,
        departure_time = ?,
        arrival_time = ?,
        price = ?,
        total_seats = ?,
        available_seats = ?,
        status = ?
        WHERE id = ?
    `;

    const values = [
        source,
        destination,
        departure_time,
        arrival_time,
        price,
        total_seats,
        available_seats,
        status,
        id
    ];

    db.query(sql, values, (err, result) => {

        if (err) {
            return res.status(500).json({
                message: "Database error",
                error: err.message
            });
        }

        if (result.affectedRows === 0) {
            return res.status(404).json({
                message: "Trip not found"
            });
        }

        res.status(200).json({
            message: "Trip updated successfully"
        });
    });
};


// 5. DELETE TRIP
exports.deleteTrip = (req, res) => {

    const { id } = req.params;

    if (!/^[1-9]\d*$/.test(id)) {
        return res.status(400).json({
            message: "Invalid trip ID"
        });
    }

    const sql = "DELETE FROM trips WHERE id = ?";

    db.query(sql, [id], (err, result) => {

        if (err) {
            return res.status(500).json({
                message: "Database error"
            });
        }

        if (result.affectedRows === 0) {
            return res.status(404).json({
                message: "Trip not found"
            });
        }

        res.status(200).json({
            message: "Trip deleted successfully"
        });
    });
};


