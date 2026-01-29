const Slot = require("../models/Slot");
const Doctor = require("../models/Doctor");
const Token = require("../models/Token");

async function getSlotsForDoctor(req, res) {
  try {
    const { doctorId } = req.params;
    const { date } = req.query;

    const doctor = await Doctor.findById(doctorId);
    if (!doctor) {
      return res.status(404).json({ message: "Doctor not found" });
    }

    const dateFilter = date || new Date().toISOString().slice(0, 10);

    const slots = await Slot.find({ doctor: doctorId, date: dateFilter }).sort({
      timeRange: 1,
    });

    const slotsWithCounts = await Promise.all(
      slots.map(async (slot) => {
        const totalTokens = await Token.countDocuments({ slot: slot._id });
        const bookedTokens = await Token.countDocuments({
          slot: slot._id,
          state: "BOOKED",
        });
        const waitlistedTokens = await Token.countDocuments({
          slot: slot._id,
          state: "WAITLISTED",
        });

        return {
          ...slot.toObject(),
          totalTokens,
          bookedTokens,
          waitlistedTokens,
        };
      }),
    );

    return res.json(slotsWithCounts);
  } catch (error) {
    console.error("[GET_SLOTS] Error:", error.message);
    return res
      .status(500)
      .json({ message: "Failed to fetch slots", error: error.message });
  }
}

module.exports = {
  getSlotsForDoctor,
};
