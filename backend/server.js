
const express = require("express");
const cors = require("cors");
const cookieParser = require("cookie-parser");

require("dotenv").config();

const studentRoutes = require("./routes/student");

const app = express();

if (!process.env.JWT_SECRET) {
    console.error("JWT_SECRET is missing from the .env file.");
    process.exit(1);
}

app.use(cors({
    origin: [
        "http://localhost:5500",
        "http://127.0.0.1:5500"
    ],
    credentials: true
}));

app.use(express.json());
app.use(cookieParser());

app.use("/api/student", studentRoutes);

app.get("/", (req, res) => {
    res.send("UNIDOCS Backend is Running...");
});

const PORT = 5000;

app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});
