const mongoose = require("mongoose");

const DEFAULT_ROLE_TRACKS = [
  "MERN Stack",
  "Full-Stack",
  "Frontend",
  "Backend",
  "Database",
  "Software Developer",
  "Python / Django",
];

const DEFAULT_RESUME_LIBRARY = [
  { name: "MERN Stack Resume", driveUrl: "" },
  { name: "Frontend Developer (React) Resume", driveUrl: "" },
  { name: "Backend / API Developer Resume", driveUrl: "" },
  { name: "Python & Django Resume", driveUrl: "" },
];

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    greetingName: { type: String, default: "", trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true },
    isVerified: { type: Boolean, default: false },
    otpCode: { type: String, default: "" },
    otpExpiresAt: { type: Date, default: null },
    otpPurpose: { type: String, default: "" },
    workspaceLabel: { type: String, default: "IT & Software Search" },
    location: { type: String, default: "Bengaluru, India" },
    githubUrl: { type: String, default: "" },
    linkedinUrl: { type: String, default: "" },
    portfolioUrl: { type: String, default: "" },
    weeklyGoal: { type: Number, default: 6 },
    theme: { type: String, enum: ["light", "dark", "system"], default: "light" },
    defaultWorkMode: { type: String, enum: ["Hybrid", "Remote", "On-site"], default: "Hybrid" },
    defaultRoleTrack: { type: String, default: "Full-Stack" },
    roleTracks: { type: [String], default: DEFAULT_ROLE_TRACKS },
    resumeLibrary: {
      type: [{ name: String, driveUrl: { type: String, default: "" } }],
      default: DEFAULT_RESUME_LIBRARY,
    },
  },
  { timestamps: true, toJSON: { virtuals: true } },
);

module.exports = { userSchema, DEFAULT_ROLE_TRACKS, DEFAULT_RESUME_LIBRARY };
