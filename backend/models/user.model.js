const mongoose = require("mongoose")
const { userSchema } = require("../schema/user.schema")

const USER_MODEL = mongoose.Model("user",userSchema)

module.exports = USER_MODEL