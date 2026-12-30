const mongodb_uri = process.env.MONGODB_URI
const mongoose = require("mongoose")

const connect_db = async () => {
    try {
        await mongoose.connect(mongodb_uri)
        console.log("Database was connected successfully ✅")
    } catch (error) {
        console.log("Error in database connection ❗️")
        throw error
    }
}

module.exports = connect_db