// src/routes/seats.js
const express = require("express");
const router = express.Router();
const pool = require("../db/db"); // Postgres pool
const seatService = require("../services/seatService");

/**
 * ✅ Get all seats with correct BOOKED / AVAILABLE status
 */
router.get("/", async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT 
        s.id AS id,
        CASE 
          WHEN b.seat_id IS NOT NULL THEN 'BOOKED'
          ELSE 'AVAILABLE'
        END AS status
      FROM seats s
      LEFT JOIN bookings b ON s.id = b.seat_id
      ORDER BY CAST(SUBSTRING(s.id FROM 2) AS INTEGER);
    `);

    res.json(result.rows);
  } catch (err) {
    console.error("Seat fetch error:", err);
    res.status(500).json({ error: "Failed to fetch seats" });
  }
});

/**
 * ✅ Hold a seat (Redis lock)
 * 🔔 WebSocket event added
 */
router.post("/hold", async (req, res) => {
  const { seatId } = req.body;
  if (!seatId) {
    return res.status(400).json({ message: "seatId is required" });
  }

  try {
    const result = await seatService.holdSeat(seatId);

    if (!result.success) {
      return res.status(409).json({ message: result.message });
    }

    // 🔔 Emit socket event
    const io = req.app.get("io");
    io.emit("seat_update", {
      seatId,
      status: "HELD",
    });

    res.json({
      message: `Seat ${seatId} held for 2 minutes`,
      lockId: result.lockId,
    });
  } catch (err) {
    console.error("HOLD ERROR:", err.message);
    res.status(500).json({ message: "Failed to hold seat" });
  }
});

/**
 * ✅ Book a seat (after payment)
 * 🔔 WebSocket event added
 */
router.post("/book", async (req, res) => {
  const { seatId, lockId } = req.body;

  if (!seatId || !lockId) {
    return res
      .status(400)
      .json({ message: "seatId and lockId are required to book a seat" });
  }

  try {
    const result = await seatService.bookSeat(seatId, lockId);

    if (!result.success) {
      return res.status(400).json({ message: result.message });
    }

    // 🔔 Emit socket event
    const io = req.app.get("io");
    io.emit("seat_update", {
      seatId,
      status: "BOOKED",
    });

    res.json({ message: `Seat ${seatId} booked successfully` });
  } catch (err) {
    console.error("BOOKING ERROR:", err.message);
    res.status(500).json({ message: "Failed to book seat" });
  }
});

module.exports = router;
