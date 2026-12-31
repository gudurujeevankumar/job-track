const bcrypt = require("bcryptjs");
const crypto = require("crypto");
const JWT = require("jsonwebtoken");
const JWT_SECRET = process.env.JWT_SECRET;

const USER_MODEL = require("../models/user.model");
const sendEmail = require("../services/email.service");

const SALT_ROUNDS = 10;

// 3. Send Cookie and Token (why token - if cookie not works so for fallback)
//    Main usecase (modularity // usability)
//       of this function is when user verify-email user directly navigate to dashboard without login again
//       after login we use this for sending token

const sendCookieAndToken = (res, user, message) => {
  const token = JWT.sign({ userid: user._id }, JWT_SECRET, { expiresIn: "7d" });

  const isProd = process.env.NODE_ENV === "production"; // for deciding weather the env is for local or prod
  res.cookie("token", token, {
    httpOnly: true, // prevent accessing cookies through js in client
    sameSite: isProd ? "none" : "lax", //none - production, lax - local
    secure: isProd, //false - http, true - https
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });

  //  preventing sefety of sending sensitive data to client
  const safeUser = user.toObject();
  delete safeUser.password;
  delete safeUser.otpCode;

  return res.status(200).json({ message, token, user: safeUser });
};

//1. Auth controller --> POST v1/auth/register
const register_controller = async (req, res) => {
  try {
    const { name, email, password } = req.body || {};

    if (!name || !email || !password) {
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
    const otpCode = String(crypto.randomInt(100000, 1000000));
    const otpExpiresAt = new Date(Date.now() + 10 * 60 * 1000);

    if (existing && !existing.isVerified) {
      existing.name = name.trim();
      existing.greetingName = name.trim().split(" ")[0];
      existing.email = cleanEmail;
      existing.password = hashedPass;
      existing.otpCode = otpCode;
      existing.otpExpiresAt = otpExpiresAt;
      existing.otpPurpose = "verify";
      await existing.save();
    } else {
      await USER_MODEL.create({
        name: name.trim(),
        greetingName: name.trim().split(" ")[0],
        email: cleanEmail,
        password: hashedPass,
        otpCode,
        otpExpiresAt,
        otpPurpose: "verify",
      });
    }

    // Sending email to user with otp to verify email
    await sendEmail({
      to: cleanEmail,
      subject: "Verify your JobTrack Email",
      text: `Hi ${name}, your verification OTP is ${otpCode}. Valid for 10 minutes.`,
      htmlTemplate: "verifyOtpEmail.html",
      variables: {
        NAME: name.trim(),
        OTP: otpCode,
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

// 2. Verify OTP controller POST v1/auth/verify-otp

const verify_otp_controller = async (req, res) => {
  try {
    const { email, otpCode, otpPurpose } = req.body || {};
    
    // empty field validation
    if (!email || !otpCode) {
      return res
        .status(400)
        .json({ message: "Email and 6-digit OTP are required" });
    }

    const user = await USER_MODEL.findOne({
      email: email.trim().toLowerCase(),
    }).select("-password");

    if (!user || !user.otpCode) {
      return res
        .status(400)
        .json({ message: "No active OTP found. Please resend." });
    }

    if (user.otpExpiresAt < new Date()) {
      return res
        .status(400)
        .json({ message: "OTP has expired, Please request a new one." });
    }

    // OTP validation
    if (user.otpCode !== String(otpCode).trim()) {
      return res.status(400).json({ message: "Invalid OTP code!" });
    }

    if (user.otpPurpose === "reset" || otpPurpose === "reset") {
      return res
        .status(200)
        .json({
          verified: true,
          message: "OTP verified! Set your new password.",
        });
    }

    user.isVerified = true;
    user.otpCode = "";
    user.otpExpiresAt = null;
    user.otpPurpose = "";
    await user.save();

    await sendEmail({
      to: user.email,
      subject: "Welcome to JobTrack!",
      text: `Hi ${user.name}, welcome to JobTrack! Start tracking your applications cleanly.`,
      htmlTemplate: "welcomeEmail.html",
      variables: {
        NAME: user.name,
      },
    }).catch((err) => console.error("Welcome email failed:", err.message));

    return sendCookieAndToken(res, user, "Email verified successfully!");
  } catch (error) {
    console.error("Verify OTP error:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
};

module.exports = { register_controller, verify_otp_controller };
