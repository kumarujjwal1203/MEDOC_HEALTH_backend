const Doctor = require("../models/Doctor");
const Slot = require("../models/Slot");
const Token = require("../models/Token");
const { allocateToken, cancelToken } = require("./tokenAllocationService");
const { SLOT_TIMES } = require("../utils/constants");

function getTodayDateString() {
  const today = new Date();
  return today.toISOString().slice(0, 10);
}

async function simulateOneDay() {
  const date = getTodayDateString();
  console.log("================ SIMULATION START ================");
  console.log("Simulating OPD day for date:", date);

  const doctors = await Doctor.find({});
  if (doctors.length === 0) {
    throw new Error("No doctors found. Please call /doctors/seed first.");
  }

  const doctor = doctors[0];
  const slot = await Slot.findOne({
    doctor: doctor._id,
    date,
    timeRange: SLOT_TIMES[0],
  });

  if (!slot) {
    throw new Error(
      "No slots found for today. Make sure seeding has created today's slots.",
    );
  }

  console.log("Using doctor:", doctor.name, "slot:", slot.timeRange);

  const bookingRequests = [
    { patientName: "Alice WalkIn", source: "WALK_IN" },
    { patientName: "Bob Online", source: "ONLINE" },
    { patientName: "Charlie FollowUp", source: "FOLLOW_UP" },
    { patientName: "Diana Paid", source: "PAID_PRIORITY" },
  ];

  const createdTokens = [];

  for (const req of bookingRequests) {
    const result = await allocateToken({
      patientName: req.patientName,
      doctorId: doctor._id,
      slotId: slot._id,
      source: req.source,
    });
    createdTokens.push(result.token);
  }

  console.log("--- AFTER INITIAL BOOKINGS ---");
  let tokensInSlot = await Token.find({ slot: slot._id }).sort({
    createdAt: 1,
  });
  tokensInSlot.forEach((t) =>
    console.log(
      "Token",
      t._id.toString(),
      "| patient:",
      t.patientName,
      "| source:",
      t.source,
      "| priority:",
      t.priority,
      "| state:",
      t.state,
    ),
  );

  if (createdTokens[0]) {
    console.log("--- CANCELLING A TOKEN ---");
    await cancelToken(createdTokens[0]._id);
  }

  console.log("--- AFTER CANCELLATION AND PROMOTION ---");
  tokensInSlot = await Token.find({ slot: slot._id }).sort({ createdAt: 1 });
  tokensInSlot.forEach((t) =>
    console.log(
      "Token",
      t._id.toString(),
      "| patient:",
      t.patientName,
      "| source:",
      t.source,
      "| priority:",
      t.priority,
      "| state:",
      t.state,
    ),
  );

  console.log("--- INSERTING EMERGENCY TOKEN ---");
  const emergencyResult = await allocateToken({
    patientName: "Emergency Patient",
    doctorId: doctor._id,
    slotId: slot._id,
    source: "EMERGENCY",
    isEmergency: true,
  });

  console.log(
    "Emergency token created with ID:",
    emergencyResult.token._id.toString(),
  );
  if (emergencyResult.displacedToken) {
    console.log(
      "Emergency token displaced token ID:",
      emergencyResult.displacedToken._id.toString(),
      "which is now state:",
      emergencyResult.displacedToken.state,
    );
  }

  console.log("--- FINAL SLOT STATE ---");
  tokensInSlot = await Token.find({ slot: slot._id }).sort({ createdAt: 1 });
  tokensInSlot.forEach((t) =>
    console.log(
      "Token",
      t._id.toString(),
      "| patient:",
      t.patientName,
      "| source:",
      t.source,
      "| priority:",
      t.priority,
      "| state:",
      t.state,
    ),
  );

  console.log("================ SIMULATION END =================");

  return {
    date,
    doctor,
    slot,
    tokens: tokensInSlot,
  };
}

module.exports = {
  simulateOneDay,
};
