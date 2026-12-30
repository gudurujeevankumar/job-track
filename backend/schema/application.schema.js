const mongoose = require("mongoose");

const APPLICATION_STATUSES = ["Applied", "Assessment", "Interview", "Offer", "On Hold", "Rejected"];
const WORK_MODES = ["Hybrid", "Remote", "On-site"];
const JOB_TYPES = ["Full-time", "Internship", "Contract", "Part-time", "Freelance"];
const ROUND_RESULTS = ["Scheduled", "Pending", "Passed", "Failed"];

// Embedded subdocument: HR, recruiter, or hiring manager contact
const contactSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, "Contact name is required"], trim: true },
    role: { type: String, default: "HR / Recruiter", trim: true },
    team: { type: String, default: "", trim: true },
    linkedinUrl: { type: String, default: "", trim: true },
    email: { type: String, default: "", trim: true },
    notes: { type: String, default: "", trim: true },
  },
  { _id: true, toJSON: { virtuals: true } }
);

// Embedded subdocument: individual interview round & questions log
const interviewRoundSchema = new mongoose.Schema(
  {
    roundName: { type: String, required: [true, "Round name is required"], trim: true },
    dateInput: { type: String, required: [true, "Round date (YYYY-MM-DD) is required"], trim: true },
    topics: { type: [String], default: [] },
    questionsAsked: { type: String, default: "", trim: true },
    experience: { type: String, default: "", trim: true },
    result: { type: String, enum: ROUND_RESULTS, default: "Scheduled" },
  },
  { _id: true, toJSON: { virtuals: true } }
);

const applicationSchema = new mongoose.Schema(
  {
    // Identity & ownership
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "user", required: true, index: true },

    // Core job & role info
    company: { type: String, required: [true, "Company name is required"], trim: true },
    jobTitle: { type: String, required: [true, "Job title is required"], trim: true },
    jobId: { type: String, default: "", trim: true },
    roleCategory: { type: String, default: "Full-Stack", trim: true },
    experienceLevel: { type: String, default: "Fresher (0–1 yr)", trim: true },
    techStack: { type: [String], default: [] },

    // Pipeline, dates & logistics
    status: { type: String, enum: APPLICATION_STATUSES, default: "Applied" },
    appliedDateInput: { type: String, required: true, trim: true },
    nextFollowUpDate: { type: String, default: "", trim: true },
    workMode: { type: String, enum: WORK_MODES, default: "Hybrid" },
    jobType: { type: String, enum: JOB_TYPES, default: "Full-time" },
    salary: { type: String, default: "", trim: true },
    location: { type: String, default: "", trim: true },
    source: { type: String, default: "LinkedIn", trim: true },

    // Links, resume & notes
    industry: { type: String, default: "IT & Software", trim: true },
    website: { type: String, default: "", trim: true },
    companyLinkedinUrl: { type: String, default: "", trim: true },
    jobUrl: { type: String, default: "", trim: true },
    hiringTeam: { type: String, default: "", trim: true },
    description: { type: String, default: "", trim: true },
    notes: { type: String, default: "", trim: true },
    resume: { type: String, default: "", trim: true },
    resumeUrl: { type: String, default: "", trim: true },

    // Embedded subdocuments
    contacts: { type: [contactSchema], default: [] },
    interviewRounds: { type: [interviewRoundSchema], default: [] },
  },
  { timestamps: true, toJSON: { virtuals: true } }
);

applicationSchema.index({ userId: 1, appliedDateInput: -1 });

module.exports = {
  applicationSchema,
  APPLICATION_STATUSES,
  WORK_MODES,
  JOB_TYPES,
  ROUND_RESULTS,
};
