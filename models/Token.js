const mongoose = require("mongoose");
const { TOKEN_STATES } = require("../utils/constants");

const tokenSchema = new mongoose.Schema(
  {
    patientName: {
      type: String,
      required: true,
      trim: true,
    },
    source: {
      type: String,
      required: true,
      enum: ["EMERGENCY", "PAID_PRIORITY", "FOLLOW_UP", "ONLINE", "WALK_IN"],
    },
    priority: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
    },
    state: {
      type: String,
      enum: Object.values(TOKEN_STATES),
      default: TOKEN_STATES.BOOKED,
    },
    slot: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Slot",
      required: true,
    },
    doctor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Doctor",
      required: true,
    },

    sequenceNumber: {
      type: Number,
      default: 0,
    },

    isActiveInSlot: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  },
);

module.exports = mongoose.model("Token", tokenSchema);
