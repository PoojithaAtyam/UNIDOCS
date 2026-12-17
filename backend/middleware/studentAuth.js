
const jwt = require("jsonwebtoken");

function studentAuth(req, res, next) {
    const token = req.cookies?.studentToken;

    if (!token) {
        return res.status(401).json({
            success: false,
            message: "Please login to continue."
        });
    }

    try {
        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET
        );

        if (decoded.role !== "student" || !decoded.studentID) {
            return res.status(403).json({
                success: false,
                message: "Student access only."
            });
        }

        req.student = {
            id: decoded.studentID
        };

        next();

    } catch (error) {
        return res.status(401).json({
            success: false,
            message: "Your session has expired. Please login again."
        });
    }
}

module.exports = studentAuth;
