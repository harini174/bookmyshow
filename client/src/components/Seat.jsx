import React from "react";

const Seat = ({ seat, isSelected, onClick }) => {
  let bgColor = "#ccc";

  switch (seat.status) {
    case "AVAILABLE":
      bgColor = "#c8f7c5";
      break;
    case "HELD":
      bgColor = "#ffeaa7";
      break;
    case "BOOKED":
      bgColor = "#ff7675";
      break;
    default:
      bgColor = "#ccc";
  }

  if (isSelected) {
    bgColor = "#74b9ff"; // selected blue
  }

  return (
    <div
      onClick={seat.status === "AVAILABLE" ? onClick : undefined}
      style={{
        width: "70px",
        height: "70px",
        margin: "8px",
        backgroundColor: bgColor,
        borderRadius: "10px",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        cursor: seat.status === "AVAILABLE" ? "pointer" : "not-allowed",
        boxShadow: "0 3px 6px rgba(0,0,0,0.25)",
        fontWeight: "bold",
        userSelect: "none",
      }}
    >
      <div>{seat.id}</div>
      <div style={{ fontSize: "12px", marginTop: "4px" }}>
        {seat.status}
      </div>
    </div>
  );
};

export default Seat;
