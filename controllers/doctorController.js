const Doctor = require("../models/Doctor");
const Slot = require("../models/Slot");
const { SLOT_TIMES, DEFAULT_SLOT_CAPACITY } = require("../utils/constants");

function getTodayDateString() {
  const today = new Date();
  return today.toISOString().slice(0, 10);
}

async function seedDoctors(req, res) {
  try {
    const existing = await Doctor.find({});
    if (existing.length > 0) {
      await Doctor.deleteMany({});
      await Slot.deleteMany({});
      console.log("[SEED] Cleared existing doctors and slots.");
    }

    const doctorsToCreate = [
      { name: "Dr. Alice", specialization: "General Physician", code: "DOC1" },
      { name: "Dr. Bob", specialization: "Cardiologist", code: "DOC2" },
      { name: "Dr. Charlie", specialization: "Orthopedic", code: "DOC3" },
    ];

    const createdDoctors = await Doctor.insertMany(doctorsToCreate);
    const date = getTodayDateString();

    const slotsToCreate = [];

    createdDoctors.forEach((doctor) => {
      SLOT_TIMES.forEach((timeRange) => {
        slotsToCreate.push({
          doctor: doctor._id,
          date,
          timeRange,
          maxCapacity: DEFAULT_SLOT_CAPACITY,
        });
      });
    });

    const createdSlots = await Slot.insertMany(slotsToCreate);

    console.log("[SEED] Seeded doctors and slots for date:", date);
    return res.status(201).json({
      message: "Seeded 3 doctors and their slots for today.",
      doctors: createdDoctors,
      slots: createdSlots,
    });
  } catch (error) {
    console.error("[SEED] Error while seeding doctors:", error.message);
    return res
      .status(500)
      .json({ message: "Failed to seed doctors", error: error.message });
  }
}

// GET /doctors
async function getDoctors(req, res) {
  try {
    const doctors = await Doctor.find({}).sort({ createdAt: 1 });
    return res.json(doctors);
  } catch (error) {
    console.error("[GET_DOCTORS] Error:", error.message);
    return res
      .status(500)
      .json({ message: "Failed to fetch doctors", error: error.message });
  }
}

module.exports = {
  seedDoctors,
  getDoctors,
};
