
const bcrypt = require("bcrypt");
const db = require("./config/db");

const students = [
    { student_id: "2024002", password: "2024002" },
    { student_id: "2024003", password: "2024003" },
    { student_id: "202412", password: "202412" }
];

async function resetPasswords() {
    try {
        for (const student of students) {
            const hashedPassword = await bcrypt.hash(
                student.password,
                10
            );

            await new Promise((resolve, reject) => {
                const sql = `
                    UPDATE students
                    SET password_hash = ?, first_login = 1
                    WHERE student_id = ?
                `;

                db.query(
                    sql,
                    [hashedPassword, student.student_id],
                    (err, result) => {
                        if (err) return reject(err);

                        if (result.affectedRows === 0) {
                            return reject(
                                new Error(
                                    `Student ${student.student_id} not found`
                                )
                            );
                        }

                        console.log(
                            `Password reset for ${student.student_id}`
                        );

                        resolve();
                    }
                );
            });
        }

        console.log("All student passwords reset successfully.");
    } catch (error) {
        console.error("Password reset failed:", error);
        process.exitCode = 1;
    } finally {
        db.end();
    }
}

resetPasswords();
