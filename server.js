const express = require("express");
const cors = require("cors");
const morgan = require("morgan");
const dotenv = require("dotenv");
const connectDB = require("./config/db");

dotenv.config();

const app = express();

app.use(cors());
app.use(express.json());
app.use(morgan("dev"));

app.get("/", (req, res) => {
  res.json({ message: "OPD Token Allocation Engine Backend is running" });
});

// Routes
app.use("/doctors", require("./routes/doctorRoutes"));
app.use("/slots", require("./routes/slotRoutes"));
app.use("/tokens", require("./routes/tokenRoutes"));
app.use("/simulate", require("./routes/simulateRoutes"));

app.use((err, req, res, next) => {
  console.error("[GLOBAL_ERROR]", err);
  res
    .status(500)
    .json({ message: "Internal server error", error: err.message });
});

const PORT = process.env.PORT;

// Server
connectDB().then(() => {
  app.listen(PORT, () => {
    console.log(`Backend server listening on http://localhost:${PORT}`);
  });
});
