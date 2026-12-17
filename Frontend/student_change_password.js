
async function changePassword() {

    const newPassword = document.getElementById("newPassword").value;
    const confirmPassword = document.getElementById("confirmPassword").value;

    const passwordPattern =
        /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9\s])\S{8,}$/;

    if (!newPassword || !confirmPassword) {
        alert("Please fill all fields.");
        return;
    }

    if (!passwordPattern.test(newPassword)) {
        alert(
            "Password must contain at least 8 characters, " +
            "one uppercase letter, one lowercase letter, " +
            "one number and one special character. Spaces are not allowed."
        );
        return;
    }

    if (newPassword !== confirmPassword) {
        alert("Passwords do not match.");
        return;
    }

    try {

        const response = await fetch(
            "http://localhost:5000/api/student/change-password",
            {
                method: "POST",
                credentials: "include",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    newPassword: newPassword
                })
            }
        );

        const data = await response.json();

        if (data.success) {
            alert("Password Changed Successfully");
            window.location.href = "student_dashboard.html";
        } else {
            alert(data.message || "Password change failed.");
        }

    } catch (error) {
        console.error("Password change error:", error);
        alert("Cannot connect to backend.");
    }
}
