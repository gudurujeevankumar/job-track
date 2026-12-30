const JWT = require("jsonwebtoken");
const USER_MODEL = require("../models/user.model");

const authentication = async (req,res,next) => {
    try {
        
        const cookieToken = req.cookies?.token;
        const headerToken = req.headers.authorization?.split(" ")[1]
        const token = cookieToken || headerToken

        if(!token) return res.status(401).json({status: false, message : "Please login"})
        
        const decoded = JWT.verify(token,process.env.JWT_SECRET)
        const user = await USER_MODEL.findById(decoded.userid).select("-password -otpCode") // here select is used for skiping password and otpCode

        if(!user) return res.status(401).json({status : false, message : "User not found"})
        
        req.userId = user._id
        req.user = user
        console.log("Middleware authentication successfull")
        next()
    } catch (error) {
        if(error.name === "TokenExpiredError") return res.status(401).json({status : false, message : "Session expired, please login again"})

        return res.status(401).json({ status: false, message: "Invalid token" });
    }
}

module.exports = authentication