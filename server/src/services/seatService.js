// src/services/seatService.js
const redisClient = require("../redis/redisClient");
const pool = require("../db/db");
const { v4: uuidv4 } = require("uuid");

const HOLD_TIME = 120; // seconds
const TOTAL_SEATS = 30;

// Get all seats with status
async function getSeats() {
  try {
    // 1️⃣ Fetch booked seats from Postgres
    const { rows: bookedSeats } = await pool.query("SELECT seat_id FROM bookings");
    const bookedSet = new Set(bookedSeats.map(b => b.seat_id));

    // 2️⃣ Fetch Redis locks for all seats
    const seatKeys = Array.from({ length: TOTAL_SEATS }, (_, i) => `seat:A${i + 1}`);
    const locks = await redisClient.mget(seatKeys);

    // 3️⃣ Build seat list with accurate status
    const seats = seatKeys.map((key, idx) => {
      const seatId = key.split(":")[1];
      if (bookedSet.has(seatId)) return { id: seatId, status: "BOOKED" };
      if (locks[idx]) return { id: seatId, status: "HELD" };
      return { id: seatId, status: "AVAILABLE" };
    });

    return seats;
  } catch (err) {
    console.error("Error fetching seats:", err.message);
    throw new Error("Failed to fetch seats");
  }
}

// Hold a seat for 2 minutes
async function holdSeat(seatId) {
  try {
    const lockKey = `seat:${seatId}`;
    const lockValue = uuidv4();

    // NX = only set if not exists, EX = expire in seconds
    const result = await redisClient.set(lockKey, lockValue, { NX: true, EX: HOLD_TIME });

    if (result !== "OK") {
      return { success: false, message: "Seat is already held" };
    }

    return { success: true, lockId: lockValue };
  } catch (err) {
    console.error("Hold seat error:", err.message);
    return { success: false, message: "Failed to hold seat" };
  }
}

// Book a seat
async function bookSeat(seatId, lockId) {
  const lockKey = `seat:${seatId}`;

  try {
    // 🔹 DEBUG: log incoming seatId and lockId
    console.log("Booking seat:", seatId, "with lockId:", lockId);

    // 1️⃣ Verify Redis lock
    const existingLock = await redisClient.get(lockKey);

    // 🔹 DEBUG: log what Redis currently has for this seat
    console.log("Existing lock in Redis:", existingLock);

    if (!existingLock || existingLock !== lockId) {
      return { success: false, message: "Seat lock expired or invalid" };
    }

    const client = await pool.connect();
    try {
      await client.query("BEGIN");

      // 2️⃣ Double-check DB to prevent race condition
      const { rows } = await client.query("SELECT * FROM bookings WHERE seat_id = $1", [seatId]);
      if (rows.length > 0) {
        await client.query("ROLLBACK");
        return { success: false, message: "Seat already booked" };
      }

      // 3️⃣ Insert booking
      await client.query("INSERT INTO bookings (id, seat_id) VALUES ($1, $2)", [uuidv4(), seatId]);
      await client.query("COMMIT");

      // 4️⃣ Remove Redis lock
      await redisClient.del(lockKey);

      return { success: true };
    } catch (err) {
      await client.query("ROLLBACK");
      console.error("DB Booking Error:", err.message);
      return { success: false, message: "Booking failed" };
    } finally {
      client.release();
    }
  } catch (err) {
    console.error("Book seat error:", err.message);
    return { success: false, message: "Failed to book seat" };
  }
}

module.exports = {
  getSeats,
  holdSeat,
  bookSeat,
};
