const bcrypt = require("bcryptjs");
const crypto = require("crypto");

const USER_MODEL = require("../models/user.model");
const sendEmail = require("../services/email.service");

const SALT_ROUNDS = 10;

const register_controller = async (req, res) => {
  try {
    const { name, email, password } = req.body || {};

    if ((!name || !email || !password)) {
      return res.status(400).json({ message: "Insufficient data" });
    }

    // Password validation
    const passRegex =
      /^(?=.*?[a-z])(?=.*?[A-Z])(?=.*?[0-9])(?=.*?[!@#$%^&*?]).{8,}$/;
    if (!passRegex.test(password))
      return res.status(422).json({
        message: "Invalid password pattern",
        info: "Unprocessable Entity",
      });

    // Email validation
    const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    if (!emailRegex.test(email))
      return res.status(422).json({
        message: "Provide correct pattern email",
        info: "Unprocessable Entity",
      });

    const cleanEmail = email.trim().toLowerCase();
    const existing = await USER_MODEL.findOne({ email: cleanEmail });

    if (existing && existing.isVerified)
      return res
        .status(409)
        .json({ message: "Email already exist", info: "Valid but conflict" });

    // Necessary things to store the data
    const hashedPass = await bcrypt.hash(password, SALT_ROUNDS);
    const otp = String(crypto.randomInt(100000, 1000000));
    const otpExpiresAt = new Date(Date.now() + 10 * 60 * 1000);

    if (existing && !existing.isVerified) {
      existing.name = name.trim();
      existing.greetingName = name.trim().split(" ")[0];
      existing.email = cleanEmail;
      existing.password = hashedPass;
      existing.otpCode = otp;
      existing.otpExpiresAt = otpExpiresAt;
      existing.otpPurpose = "verify";
      await existing.save();
    } else {
      await USER_MODEL.create({
        name: name.trim(),
        greetingName: name.trim().split(" ")[0],
        email: cleanEmail,
        password: hashedPass,
        otpCode: otp,
        otpExpiresAt,
        otpPurpose: "verify",
      });
    }

    // Sending email to user with otp to verify email
    await sendEmail({
      to : cleanEmail,
      subject: "Verify your JobTrack Email",
      text: `Hi ${name}, your verification OTP is ${otp}. Valid for 10 minutes.`,
      htmlTemplate: "verifyOtpEmail.html",
      variables: {
        NAME: name.trim(),
        OTP: otp,
      },
    });

    res.status(201).json({
      message: "Registered successfully! Check email for OTP.",
      email: cleanEmail,
    });
  } catch (error) {
    console.error("Register error:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
};

module.exports = { register_controller };
