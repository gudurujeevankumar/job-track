const { register_controller, verify_otp_controller, resend_otp_controller, login_controller, logout_controller, forgot_password_controller, reset_password_controller } = require("../controllers/auth.controllers")

const authRouter = require("express").Router()


// auth routes
authRouter.post("/register",register_controller);
authRouter.post("/verify-otp",verify_otp_controller);
authRouter.post("/resend-otp", resend_otp_controller);
authRouter.post("/login", login_controller);
authRouter.post("/logout", logout_controller);
authRouter.post("/forgot-password", forgot_password_controller);
authRouter.post("/reset-password", reset_password_controller);




module.exports = {authRouter}