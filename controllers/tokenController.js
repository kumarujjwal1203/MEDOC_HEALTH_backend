const Token = require("../models/Token");
const Slot = require("../models/Slot");
const Doctor = require("../models/Doctor");
const {
  allocateToken,
  cancelToken,
} = require("../services/tokenAllocationService");
const { TOKEN_STATES } = require("../utils/constants");

// Helper to get date string
function getDateString(value) {
  if (value) return value;
  return new Date().toISOString().slice(0, 10);
}

// POST /tokens
async function createToken(req, res) {
  try {
    const { patientName, doctorId, slotId, source } = req.body;

    if (!patientName || !doctorId || !slotId || !source) {
      return res
        .status(400)
        .json({
          message: "patientName, doctorId, slotId and source are required",
        });
    }

    const doctor = await Doctor.findById(doctorId);
    const slot = await Slot.findById(slotId);
    if (!doctor || !slot) {
      return res.status(404).json({ message: "Doctor or Slot not found" });
    }

    const result = await allocateToken({
      patientName,
      doctorId,
      slotId,
      source,
    });

    return res.status(201).json({
      message: "Token created",
      token: result.token,
      displacedToken: result.displacedToken,
      wasWaitlisted: result.wasWaitlisted,
    });
  } catch (error) {
    console.error("[CREATE_TOKEN] Error:", error.message);
    return res
      .status(500)
      .json({ message: "Failed to create token", error: error.message });
  }
}

// POST /tokens/emergency
async function createEmergencyToken(req, res) {
  try {
    const { patientName, doctorId, slotId } = req.body;

    if (!patientName || !doctorId || !slotId) {
      return res
        .status(400)
        .json({ message: "patientName, doctorId and slotId are required" });
    }

    const doctor = await Doctor.findById(doctorId);
    const slot = await Slot.findById(slotId);
    if (!doctor || !slot) {
      return res.status(404).json({ message: "Doctor or Slot not found" });
    }

    const result = await allocateToken({
      patientName,
      doctorId,
      slotId,
      source: "EMERGENCY",
      isEmergency: true,
    });

    return res.status(201).json({
      message: "Emergency token created",
      token: result.token,
      displacedToken: result.displacedToken,
      wasWaitlisted: result.wasWaitlisted,
    });
  } catch (error) {
    console.error("[EMERGENCY_TOKEN] Error:", error.message);
    return res
      .status(500)
      .json({
        message: "Failed to create emergency token",
        error: error.message,
      });
  }
}

// POST /tokens/cancel/:id
async function cancelTokenHandler(req, res) {
  try {
    const { id } = req.params;
    const result = await cancelToken(id);
    return res.json({
      message: "Token cancelled and waitlist promotion (if any) complete",
      cancelledToken: result.cancelledToken,
      promotedToken: result.promotedToken,
    });
  } catch (error) {
    console.error("[CANCEL_TOKEN] Error:", error.message);
    return res
      .status(500)
      .json({ message: "Failed to cancel token", error: error.message });
  }
}

// GET /tokens/day?date=YYYY-MM-DD
async function getDayView(req, res) {
  try {
    const date = getDateString(req.query.date);

    const slots = await Slot.find({ date }).populate("doctor");
    const tokens = await Token.find({
      slot: { $in: slots.map((s) => s._id) },
    })
      .populate("slot")
      .populate("doctor")
      .sort({ createdAt: 1 });

    const view = {};

    slots.forEach((slot) => {
      const doctorId = slot.doctor._id.toString();
      if (!view[doctorId]) {
        view[doctorId] = {
          doctor: slot.doctor,
          slots: {},
        };
      }

      view[doctorId].slots[slot._id.toString()] = {
        slot,
        tokens: [],
      };
    });

    tokens.forEach((token) => {
      const doctorId = token.doctor._id.toString();
      const slotId = token.slot._id.toString();
      if (!view[doctorId]) {
        view[doctorId] = { doctor: token.doctor, slots: {} };
      }
      if (!view[doctorId].slots[slotId]) {
        view[doctorId].slots[slotId] = { slot: token.slot, tokens: [] };
      }
      view[doctorId].slots[slotId].tokens.push(token);
    });

    return res.json({ date, view });
  } catch (error) {
    console.error("[DAY_VIEW] Error:", error.message);
    return res
      .status(500)
      .json({ message: "Failed to fetch day view", error: error.message });
  }
}

module.exports = {
  createToken,
  createEmergencyToken,
  cancelTokenHandler,
  getDayView,
};
