const bcrypt = require("bcryptjs");
const crypto = require("crypto");
const JWT = require("jsonwebtoken");
const JWT_SECRET = process.env.JWT_SECRET;

const USER_MODEL = require("../models/user.model");
const sendEmail = require("../services/email.service");

const SALT_ROUNDS = 10;
const generateOtp = () => String(crypto.randomInt(100000, 1000000));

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
    const otp = generateOtp();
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
      to: cleanEmail,
      subject: "Verify your JobTrack Email",
      text: `Hi ${name}, your verification OTP is ${otp}. Valid for 10 minutes.`,
      htmlTemplate: "verifyOtpEmail.html",
      variables: {
        NAME: name.trim(),
        OTP: otp,
      },
    });

    return res.status(201).json({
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
    const { email, otp } = req.body || {};

    // empty field validation
    if (!email || !otp) {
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
    if (user.otpCode !== String(otp).trim()) {
      return res.status(400).json({ message: "Invalid OTP code!" });
    }

    if (user.otpPurpose !== "verify") {
      return res.status(400).json({ message: "Invalid verification OTP" });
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

// 4. Resend OTP controller --> POST v1/auth/resend-otp

const resend_otp_controller = async (req, res) => {
  try {
    const { email, purpose = "verify" } = req.body || {};
    if (!email) {
      return res.status(400).json({ message: "Email is required" });
    }

    const user = await USER_MODEL.findOne({
      email: email.trim().toLowerCase(),
    }).select("-password");

    if (!user) {
      return res.status(404).json({ message: "Email not found" });
    }

    const nextPurpose = purpose === "reset" ? "reset" : "verify";
    if (nextPurpose === "verify" && user.isVerified) {
      return res.status(400).json({ message: "Email is already verified" });
    }

    const otp = generateOtp();
    user.otpCode = otp;
    user.otpExpiresAt = new Date(Date.now() + 10 * 60 * 1000);
    user.otpPurpose = nextPurpose;
    await user.save();

    await sendEmail({
      to: user.email,
      subject:
        nextPurpose === "reset"
          ? "Reset your JobTrack Password"
          : "Verify your JobTrack Email",
      text: `Hi ${user.name}, your JobTrack OTP is ${otp}. Valid for 10 minutes.`,
      htmlTemplate:
        nextPurpose === "reset" ? "resetOtpEmail.html" : "verifyOtpEmail.html",
      variables: {
        NAME: user.name,
        OTP: otp,
      },
    });

    return res
      .status(200)
      .json({ message: "New OTP sent successfully", email: user.email });
  } catch (error) {
    console.error("Resend OTP error:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
};

// 5. Login controller
const login_controller = async (req, res) => {
  try {
    const { email, password } = req.body || {};

    if (!email || !password) {
      return res.status(400).json({ message: "Email and password needed!" });
    }

    const user = await USER_MODEL.findOne({ email : email.trim().toLowerCase() });

    if (!user) {
      return res.status(404).json({ message : "User not found, Register first!"});
    }

    const isPassMatch = await bcrypt.compare(password, user.password);

    if (!isPassMatch) {
      return res.status(400).json({ message: "Invalid credentials" });
    }

    if (!user.isVerified) {
      const otp = generateOtp();

      user.otpCode = otp;
      user.otpExpiresAt = new Date(Date.now() + 10 * 60 * 1000);
      user.otpPurpose = "verify";
      await user.save();

      await sendEmail({
        to: user.email,
        subject: "Verify your JobTrack email",
        text: `To verify JobTrack email use this password ${otp}`,
        htmlTemplate: "verifyOtpEmail.html",
        variables: {
          NAME: user.name,
          OTP: otp,
        },
      });

      return res.status(403).json({
        requiresOtp: true,
        email: user.email,
        message: "Please verify your email first. A new OTP was sent.",
      });
    }

    return sendCookieAndToken(res, user, "Login successfully");
  } catch (error) {
    console.error("Login error:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
};


//6. Logout controller
const logout_controller = (_req,res) =>{
    const isProd = process.env.NODE_ENV === "production"
    res.clearCookie("token",{
        httpOnly : true,
        sameSite : isProd ? "none" : "lax" ,
        secure : isProd
    });

    return res.status(200).json({ message: "Logged out successfully" });
}


// 7. Forgot Password 
const forgot_password_controller = async (req,res) =>{
    try {
       const {email} = req.body || {}
       
       if(!email){
        return res.status(400).json({message : "Email is required!"})
       }

       const user = await USER_MODEL.findOne({email : email.trim().toLowerCase()});

       if(!user){
        return res.status(404).json({message : "Email is not registered!"})
       }

       const otp = generateOtp();
       user.otpCode = otp
       user.otpExpiresAt = new Date(Date.now() + 10 * 60 * 1000)
       user.otpPurpose = "reset"
       await user.save()

       await sendEmail({
        to : user.email,
        subject : "Reset your JobTrack Password",
        text : `Hi ${user.name}, your password reset OTP is ${otp}. Valid for 10 minutes.`,
        htmlTemplate : "resetOtpEmail.html",
        variables : {
            NAME : user.name,
            OTP : otp
        }
       })

       return res.status(200).json({message : "Reset OTP sent to your email", email: user.email})
    } catch (error) {
        console.error("Forgot Password controller error:", error);
    return res.status(500).json({ message: "Internal server error" });
    }
}

// 8. Reset Password --> POST /v1/auth/reset-password
const reset_password_controller = async (req, res) => {
  try {
    const { email, otp, newPassword } = req.body || {};

    if (!email || !otp || !newPassword) {
      return res
        .status(400)
        .json({ message: "Email, OTP, and new password are required" });
    }

    const passRegex =
      /^(?=.*?[a-z])(?=.*?[A-Z])(?=.*?[0-9])(?=.*?[!@#$%^&*?]).{8,}$/;
    if (!passRegex.test(newPassword)) {
      return res
        .status(422)
        .json({ message: "New password doesn't match the requirement" });
    }

    const user = await USER_MODEL.findOne({
      email: email.trim().toLowerCase(),
    });

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    if (!user.otpCode || user.otpPurpose !== "reset") {
      return res
        .status(400)
        .json({ message: "No active reset OTP found. Please request a new one." });
    }

    if (user.otpExpiresAt < new Date()) {
      return res.status(400).json({ message: "Reset OTP has expired" });
    }

    if (user.otpCode !== String(otp).trim()) {
      return res.status(400).json({ message: "Invalid OTP" });
    }

    user.password = await bcrypt.hash(newPassword, SALT_ROUNDS);
    user.isVerified = true;
    user.otpCode = "";
    user.otpExpiresAt = null;
    user.otpPurpose = "";
    await user.save();

    return res
      .status(200)
      .json({ message: "Password updated! You can now sign in." });
  } catch (error) {
    console.error("Reset Password controller error:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
};


// 9. Get Current User / Verify Token --> GET /v1/auth/me & /v1/auth/verify
const token_verify_controller = (req, res) => {
  return res.status(200).json({
    status: true,
    message: "Session valid",
    user: req.user,
  });
};

module.exports = {
  register_controller,
  verify_otp_controller,
  resend_otp_controller,
  login_controller,
  logout_controller,
  forgot_password_controller,
  reset_password_controller,
  token_verify_controller,
};
