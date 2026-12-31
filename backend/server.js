require("dotenv").config();

const express = require("express");
const app = express();
const cors = require("cors");
const cookieParser = require("cookie-parser");

app.use(express.json());
app.use(cookieParser());
app.use(
  cors({
    origin: process.env.FRONTEND_URL || "http://localhost:5050",
    credentials: true,
  }),
);

const connect_db = require("./config/db/db.config");
const { authRouter } = require("./routes/auth.routers");

// Health check API
app.get("/health", (req, res) => {
  res.status(200).json({ message: "Server health is good" });
});

// Database connection
connect_db();


// Routes
app.use("/v1/auth",authRouter)


const port = process.env.PORT || 8080;

app.listen(port, () => {
  console.log(`
---------------------------
JobTrack Backend Started 🚀

Server: http://localhost:${port}
Health: http://localhost:${port}/health

Status: Running ✅
---------------------------
`);
});
