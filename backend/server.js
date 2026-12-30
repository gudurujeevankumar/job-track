require("dotenv").config()

const express = require("express")
const app = express()


// Health check API
app.get("/health",(req,res)=>{
    res.status(200).json({message : "Server health is good"})
})




const port = process.env.PORT
app.listen(port,()=>{
    console.log(`Server is running on port ${port}
    check health through below link
    http://localhost:${port}/health`)
})