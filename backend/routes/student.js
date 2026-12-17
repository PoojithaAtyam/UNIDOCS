
const express = require("express");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const router = express.Router();
const db = require("../config/db");
const studentAuth = require("../middleware/studentAuth");

const COOKIE_OPTIONS = {
    httpOnly: true,
    secure: false, // Local development only. Use true with HTTPS in production.
    sameSite: "lax",
    maxAge: 8 * 60 * 60 * 1000,
    path: "/"
};


// ==========================================
// STUDENT LOGIN
// ==========================================

router.post("/login", (req, res) => {
    const { collegeID, password } = req.body;

    if (!collegeID || !password) {
        return res.status(400).json({
            success: false,
            message: "College ID and Password are required"
        });
    }

    const sql = `
        SELECT
            student_id,
            name,
            email,
            department,
            year,
            password_hash,
            first_login
        FROM students
        WHERE student_id = ?
    `;

    db.query(sql, [collegeID], async (err, results) => {
        if (err) {
            console.error("Login database error:", err);

            return res.status(500).json({
                success: false,
                message: "Database Error"
            });
        }

        if (results.length === 0) {
            return res.status(401).json({
                success: false,
                message: "Invalid College ID or Password"
            });
        }

        const student = results[0];

        try {
            const passwordCorrect = await bcrypt.compare(
                password,
                student.password_hash
            );

            if (!passwordCorrect) {
                return res.status(401).json({
                    success: false,
                    message: "Invalid College ID or Password"
                });
            }

            const token = jwt.sign(
                {
                    studentID: String(student.student_id),
                    role: "student"
                },
                process.env.JWT_SECRET,
                {
                    expiresIn: "8h"
                }
            );

            res.cookie("studentToken", token, COOKIE_OPTIONS);

            return res.json({
                success: true,
                firstLogin: student.first_login,
                student: {
                    id: student.student_id,
                    name: student.name,
                    email: student.email,
                    department: student.department,
                    year: student.year
                }
            });

        } catch (error) {
            console.error("Login verification error:", error);

            return res.status(500).json({
                success: false,
                message: "Login verification failed"
            });
        }
    });
});


// ==========================================
// STUDENT LOGOUT
// ==========================================

router.post("/logout", (req, res) => {
    res.clearCookie("studentToken", {
        httpOnly: true,
        secure: false,
        sameSite: "lax",
        path: "/"
    });

    return res.json({
        success: true,
        message: "Logged out successfully"
    });
});


// ==========================================
// STUDENT CHANGE PASSWORD
// ==========================================

router.post("/change-password", studentAuth, async (req, res) => {
    const { newPassword } = req.body;

    const passwordPattern =
    /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9\s])\S{8,}$/;

    if (!newPassword || !passwordPattern.test(newPassword)) {
       return res.status(400).json({
           success: false,
           message: "Password must contain at least 8 characters, one uppercase letter, one lowercase letter, one number and one special character. Spaces are not allowed."
    });
}

    try {
        const hashedPassword = await bcrypt.hash(newPassword, 10);

        const sql = `
            UPDATE students
            SET
                password_hash = ?,
                first_login = 0
            WHERE student_id = ?
        `;

        db.query(
            sql,
            [hashedPassword, req.student.id],
            (err, result) => {
                if (err) {
                    console.error("Change password database error:", err);

                    return res.status(500).json({
                        success: false,
                        message: "Database Error"
                    });
                }

                if (result.affectedRows === 0) {
                    return res.status(404).json({
                        success: false,
                        message: "Student not found"
                    });
                }

                return res.json({
                    success: true,
                    message: "Password Changed Successfully"
                });
            }
        );

    } catch (error) {
        console.error("Password hashing error:", error);

        return res.status(500).json({
            success: false,
            message: "Password change failed"
        });
    }
});


// ==========================================
// STUDENT REQUEST DOCUMENT
// ==========================================


router.post("/request-document", studentAuth, (req, res) => {

    const { documentType, purpose } = req.body;
    const studentID = req.student.id;

    if (!documentType || !purpose || !purpose.trim()) {
        return res.status(400).json({
            success: false,
            message: "Document type and purpose are required"
        });
    }

    const checkSql = `
        SELECT COUNT(*) AS total
        FROM requests
        WHERE student_id = ?
          AND document_type = ?
          AND YEAR(request_date) = YEAR(CURDATE())
    `;

    db.query(checkSql, [studentID, documentType], (err, results) => {

        if (err) {
            console.error("Request limit database error:", err);

            return res.status(500).json({
                success: false,
                message: "Database Error"
            });
        }

        const totalRequests = Number(results[0].total);

        // Allow only two normal requests per document per calendar year.
        if (totalRequests >= 2) {
            return res.json({
                success: false,
                needSpecialRequest: true,
                message: "You have reached the limit of two requests for this document this year. Please submit a special request."
            });
        }

        const insertSql = `
            INSERT INTO requests
            (
                student_id,
                document_type,
                purpose,
                expected_date,
                withdraw_until
            )
            VALUES
            (
                ?,
                ?,
                ?,
                DATE_ADD(CURDATE(), INTERVAL 3 DAY),
                DATE_ADD(NOW(), INTERVAL 12 HOUR)
            )
        `;

        db.query(
            insertSql,
            [studentID, documentType, purpose.trim()],
            (insertErr, insertResult) => {

                if (insertErr) {
                    console.error("Document request database error:", insertErr);

                    return res.status(500).json({
                        success: false,
                        message: "Could not submit document request"
                    });
                }

                return res.json({
                    success: true,
                    message: "Request Submitted Successfully",
                    requestID: insertResult.insertId
                });

            }
        );

    });

});



// ==========================================
// STUDENT VIEW REQUEST STATUS
// ==========================================

router.get("/status/:studentID", studentAuth, (req, res) => {
    const studentID = req.student.id;

    // Prevent a student from viewing another student's requests.
    if (String(req.params.studentID) !== String(studentID)) {
        return res.status(403).json({
            success: false,
            message: "You are not allowed to view another student's requests."
        });
    }

    const sql = `
        SELECT *
        FROM requests
        WHERE student_id = ?
        ORDER BY request_date DESC
    `;

    db.query(sql, [studentID], (err, results) => {
        if (err) {
            console.error("Request status database error:", err);

            return res.status(500).json({
                success: false,
                message: "Database Error"
            });
        }

        results.forEach(request => {
            request.canWithdraw = false;

            if (
                request.status === "Pending" &&
                request.withdraw_until &&
                new Date() < new Date(request.withdraw_until)
            ) {
                request.canWithdraw = true;
            }
        });

        return res.json(results);
    });
});


// ==========================================
// STUDENT SPECIAL REQUEST
// ==========================================

router.post("/special-request", studentAuth, (req, res) => {
    const { documentType, reason } = req.body;
    const studentID = req.student.id;

    if (!documentType || !reason || !reason.trim()) {
        return res.status(400).json({
            success: false,
            message: "Document type and reason are required"
        });
    }

    const sql = `
        INSERT INTO special_requests
        (
            student_id,
            document_type,
            reason
        )
        VALUES (?, ?, ?)
    `;

    db.query(
        sql,
        [studentID, documentType, reason.trim()],
        err => {
            if (err) {
                console.error("Special request database error:", err);

                return res.status(500).json({
                    success: false,
                    message: "Database Error"
                });
            }

            return res.json({
                success: true,
                message: "Special Request Sent"
            });
        }
    );
});

module.exports = router;

// ==========================================
// STUDENT VIEW SPECIAL REQUEST STATUS
// ==========================================

router.get("/special-status", studentAuth, (req, res) => {

    const studentID = req.student.id;

    const sql = `
        SELECT
            id,
            document_type,
            reason,
            status,
            request_date
        FROM special_requests
        WHERE student_id = ?
        ORDER BY request_date DESC
    `;

    db.query(sql, [studentID], (err, results) => {

        if (err) {
            console.error("Special request status error:", err);

            return res.status(500).json({
                success: false,
                message: "Could not load special requests"
            });
        }

        return res.json(results);

    });

});