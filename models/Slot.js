const mongoose = require("mongoose");
const { DEFAULT_SLOT_CAPACITY } = require("../utils/constants");

const slotSchema = new mongoose.Schema(
  {
    doctor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Doctor",
      required: true,
    },
    date: {
      type: String,
      required: true,
    },
    timeRange: {
      type: String,
      required: true,
    },
    maxCapacity: {
      type: Number,
      default: DEFAULT_SLOT_CAPACITY,
      min: 1,
    },
  },
  {
    timestamps: true,
  },
);

slotSchema.index({ doctor: 1, date: 1, timeRange: 1 }, { unique: true });

module.exports = mongoose.model("Slot", slotSchema);
