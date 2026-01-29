const { simulateOneDay } = require("../services/simulationService");
// POST /simulate/day
async function simulateDay(req, res) {
  try {
    const result = await simulateOneDay();
    return res.json({
      message:
        "Simulation completed. Check backend logs for detailed before/after allocation.",
      date: result.date,
      doctor: result.doctor,
      slot: result.slot,
      tokens: result.tokens,
    });
  } catch (error) {
    console.error("[SIMULATE_DAY] Error:", error.message);
    return res
      .status(500)
      .json({ message: "Simulation failed", error: error.message });
  }
}

module.exports = {
  simulateDay,
};
