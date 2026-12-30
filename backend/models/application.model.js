const mongoose = require("mongoose")
const { applicationSchema } = require("../schema/application.schema")

const APPLICATION_MODEL = mongoose.model("application",applicationSchema)

module.exports = APPLICATION_MODEL