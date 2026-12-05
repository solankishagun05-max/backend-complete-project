const express = require('express');
const router = express.Router();

const {
    createTrip,
    getAllTrips,
    getTripById,
    updateTrip,
    deleteTrip
} = require('../controllers/tripcontroller');
console.log("createTrip:", typeof createTrip);
console.log("getAllTrips:", typeof getAllTrips);
console.log("getTripById:", typeof getTripById);
console.log("updateTrip:", typeof updateTrip);
console.log("deleteTrip:", typeof deleteTrip);

// Create Trip
router.post('/', createTrip);

// Get All Trips
router.get('/', getAllTrips);

// Get Trip By ID
router.get('/:id', getTripById);

// Update Trip
router.put('/:id', updateTrip);

// Delete Trip
router.delete('/:id', deleteTrip);

module.exports = router;