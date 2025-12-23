import React, { useEffect, useState } from "react";
import axios from "axios";
import Seat from "./Seat";

const API_BASE = "http://localhost:4000/api/seats";

export default function SeatMap() {
  const [seats, setSeats] = useState([]);
  const [selectedSeat, setSelectedSeat] = useState(null);
  const [lockId, setLockId] = useState(null);
  const [message, setMessage] = useState("");

  const fetchSeats = async () => {
    try {
      const res = await axios.get(API_BASE);
      setSeats(res.data);
    } catch (err) {
      console.error("Failed to fetch seats");
    }
  };

  useEffect(() => {
    fetchSeats();
  }, []);

  const holdSeat = async (seatId) => {
    try {
      const res = await axios.post(`${API_BASE}/hold`, { seatId });
      setSelectedSeat(seatId);
      setLockId(res.data.lockId);
      setMessage(`Seat ${seatId} held for 2 minutes`);
      fetchSeats();
    } catch (err) {
      setMessage(err.response?.data?.message || "Failed to hold seat");
    }
  };

  const bookSeat = async () => {
    if (!selectedSeat || !lockId) {
      setMessage("Hold a seat first");
      return;
    }

    try {
      const res = await axios.post(`${API_BASE}/book`, {
        seatId: selectedSeat,
        lockId,
      });
      setMessage(res.data.message);
      setSelectedSeat(null);
      setLockId(null);
      fetchSeats();
    } catch (err) {
      setMessage(err.response?.data?.message || "Booking failed");
    }
  };

  return (
    <div style={{ padding: "20px" }}>
      <h2>Book My Show</h2>

      {selectedSeat && (
        <p>
          🎟 Seat: <strong>{selectedSeat}</strong> (HELD)
        </p>
      )}

      <p>{message}</p>

      <div style={{ display: "flex", flexWrap: "wrap", maxWidth: "420px" }}>
        {seats.map((seat) => (
          <Seat
            key={seat.id}
            seat={seat}
            isSelected={seat.id === selectedSeat}
            onClick={() => holdSeat(seat.id)}
          />
        ))}
      </div>

      <button
        onClick={bookSeat}
        style={{
          marginTop: "20px",
          padding: "10px 25px",
          fontSize: "16px",
          cursor: "pointer",
        }}
      >
        Confirm Booking
      </button>
    </div>
  );
}
