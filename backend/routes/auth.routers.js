const { register_controller } = require("../controllers/auth.controllers")

const authRouter = require("express").Router()


// auth routes
authRouter.post("/register",register_controller);




module.exports = {authRouter}