


// ==========================================
// GET DOCUMENT NAME
// ==========================================

function getDocumentName(selectId, inputId) {

    const selected = document.getElementById(selectId).value;

    if (selected === "Other") {
        return document.getElementById(inputId).value.trim();
    }

    return selected;
}


// ==========================================
// NORMAL DOCUMENT REQUEST
// ==========================================

async function submitRequest() {

    const documentType = getDocumentName(
        "documentType",
        "otherDocument"
    );

    const purpose = document.getElementById("purpose").value.trim();

    if (!documentType || !purpose) {
        alert("Please select a document and enter the purpose.");
        return;
    }

    try {

        const response = await fetch(
            "http://localhost:5000/api/student/request-document",
            {
                method: "POST",
                credentials: "include",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    documentType,
                    purpose
                })
            }
        );

        const data = await response.json();

        // THIRD REQUEST: SHOW SPECIAL REQUEST NOTIFICATION

        if (data.needSpecialRequest) {

            const notice = document.getElementById("specialNotice");

            notice.style.display = "block";

            notice.scrollIntoView({
                behavior: "smooth",
                block: "center"
            });

            return;
        }

        if (!response.ok || !data.success) {
            alert(data.message || "Request submission failed.");
            return;
        }

        alert("Document request submitted successfully!");

        window.location.href = "student_dashboard.html";

    } catch (error) {

        console.error("Normal request error:", error);

        alert("Cannot connect to the backend. Please try again.");

    }

}


// ==========================================
// OPEN SPECIAL REQUEST FORM
// ==========================================

function openSpecialRequest() {

    document.getElementById("specialNotice").style.display = "none";

    document.getElementById("normalRequestSection").style.display = "none";

    document.getElementById("specialSection").style.display = "block";

    document.getElementById("specialSection").scrollIntoView({
        behavior: "smooth",
        block: "center"
    });

}


// ==========================================
// CANCEL SPECIAL REQUEST NOTIFICATION
// ==========================================

function closeSpecialNotice() {

    document.getElementById("specialNotice").style.display = "none";

}


// ==========================================
// SPECIAL DOCUMENT REQUEST
// ==========================================

async function submitSpecialRequest() {

    const documentType = getDocumentName(
        "specialDocumentType",
        "specialOtherDocument"
    );

    const reason = document.getElementById("specialReason").value.trim();

    if (!documentType || !reason) {
        alert("Please select a document and enter your reason.");
        return;
    }

    try {

        const response = await fetch(
            "http://localhost:5000/api/student/special-request",
            {
                method: "POST",
                credentials: "include",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    documentType,
                    reason
                })
            }
        );

        const data = await response.json();

        if (!response.ok || !data.success) {
            alert(data.message || "Special request submission failed.");
            return;
        }

        alert("Special request submitted successfully!");

        document.getElementById("specialDocumentType").value = "";
        document.getElementById("specialOtherDocument").value = "";
        document.getElementById("specialReason").value = "";

        document.getElementById("specialSection").style.display = "none";

        document.getElementById("normalRequestSection").style.display = "block";

    } catch (error) {

        console.error("Special request error:", error);

        alert("Cannot connect to the backend. Please try again.");

    }

}


// ==========================================
// SHOW CUSTOM DOCUMENT INPUTS
// ==========================================

document.getElementById("documentType").addEventListener("change", function () {

    const field = document.getElementById("otherDocument");

    field.style.display = this.value === "Other" ? "block" : "none";

    if (this.value !== "Other") {
        field.value = "";
    }

});


document.getElementById("specialDocumentType").addEventListener("change", function () {

    const field = document.getElementById("specialOtherDocument");

    field.style.display = this.value === "Other" ? "block" : "none";

    if (this.value !== "Other") {
        field.value = "";
    }

});
