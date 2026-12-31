const { register_controller, verify_otp_controller, resend_otp_controller, login_controller } = require("../controllers/auth.controllers")

const authRouter = require("express").Router()


// auth routes
authRouter.post("/register",register_controller);
authRouter.post("/verify-otp",verify_otp_controller);
authRouter.post("/resend-otp", resend_otp_controller);
authRouter.post("/login", login_controller);




module.exports = {authRouter}