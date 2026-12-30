require("dotenv").config()

const express = require("express")
const app = express()

const connect_db = require("./config/db/db.config")

// Health check API
app.get("/health",(req,res)=>{
    res.status(200).json({message : "Server health is good"})
})


// Database connection
connect_db()


const port = process.env.PORT || 8080

app.listen(port,()=>{
    console.log(`
---------------------------
JobTrack Backend Started 🚀

Server: http://localhost:${port}
Health: http://localhost:${port}/health

Status: Running ✅
---------------------------
`)
})