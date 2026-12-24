
// ==========================================
// AWS INVENTORY MANAGEMENT SYSTEM
// ==========================================

const API_BASE_URL = "https://d051djfqi6.execute-api.ap-southeast-2.amazonaws.com";


// ==========================================
// 1. UPLOAD INVENTORY CSV
// ==========================================

const uploadBtn = document.getElementById("uploadBtn");

uploadBtn.addEventListener("click", async () => {

    const fileInput = document.getElementById("csvFile");
    const status = document.getElementById("uploadStatus");
    const file = fileInput.files[0];

    if (!file) {
        status.textContent = "Please select a CSV file.";
        return;
    }

    if (!file.name.toLowerCase().endsWith(".csv")) {
        status.textContent = "Only CSV files are allowed.";
        return;
    }

    uploadBtn.disabled = true;
    status.textContent = "Generating secure upload URL...";

    try {

        const urlResponse = await fetch(`${API_BASE_URL}/upload`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                filename: file.name
            })
        });

        if (!urlResponse.ok) {
            throw new Error("Could not generate upload URL.");
        }

        const uploadData = await urlResponse.json();

        status.textContent = "Uploading CSV to Amazon S3...";

        const s3Response = await fetch(uploadData.uploadUrl, {
            method: "PUT",
            headers: {
                "Content-Type": "text/csv"
            },
            body: file
        });

        if (!s3Response.ok) {
            throw new Error("S3 upload failed.");
        }

        status.textContent = "CSV uploaded! Processing inventory...";

        const reportFilename =
            uploadData.key.split("/").pop().replace(/\.csv$/i, "_report.csv");

        await waitForReport(reportFilename);

        status.textContent = "Inventory processed successfully!";

        await loadReports();

        fileInput.value = "";

    } catch (error) {

        console.error(error);
        status.textContent = `Error: ${error.message}`;

    } finally {

        uploadBtn.disabled = false;

    }

});


// ==========================================
// 2. WAIT FOR REPORT GENERATION
// ==========================================

async function waitForReport(filename) {

    for (let attempt = 0; attempt < 20; attempt++) {

        const response = await fetch(`${API_BASE_URL}/reports`);

        if (!response.ok) {
            throw new Error("Could not check generated reports.");
        }

        const data = await response.json();

        const reportExists = data.reports.some(
            report => report.filename === filename
        );

        if (reportExists) {
            return;
        }

        await new Promise(resolve => setTimeout(resolve, 3000));

    }

    throw new Error(
        "Report processing is taking longer than expected. Refresh reports shortly."
    );

}


// ==========================================
// 3. LOAD GENERATED REPORTS
// ==========================================

async function loadReports() {

    const table = document.getElementById("reportsTable");
    const status = document.getElementById("reportsStatus");

    try {

        status.textContent = "Loading reports...";

        const response = await fetch(`${API_BASE_URL}/reports`);

        if (!response.ok) {
            throw new Error("Unable to retrieve reports.");
        }

        const data = await response.json();

        await loadLatestReportStats(data.reports);

        table.innerHTML = "";

        if (!data.reports || data.reports.length === 0) {

            table.innerHTML = `
                <tr>
                    <td colspan="4">No reports available.</td>
                </tr>
            `;

            status.textContent = "";
            return;

        }

        data.reports.sort(
            (a, b) => new Date(b.lastModified) - new Date(a.lastModified)
        );

        data.reports.forEach(report => {

            const row = document.createElement("tr");

            const nameCell = document.createElement("td");
            nameCell.textContent = report.filename;

            const sizeCell = document.createElement("td");
            sizeCell.textContent = `${(report.size / 1024).toFixed(2)} KB`;

            const dateCell = document.createElement("td");
            dateCell.textContent =
                new Date(report.lastModified).toLocaleString();

            const actionCell = document.createElement("td");

            // View Report button
            const viewButton = document.createElement("button");
            viewButton.textContent = "View Report";

            viewButton.addEventListener("click", () => {
                viewReport(report.filename);
            });

            // Download button
            const downloadButton = document.createElement("button");
            downloadButton.textContent = "Download";

            downloadButton.addEventListener("click", () => {
                downloadReport(report.filename);
            });

            actionCell.appendChild(viewButton);
            actionCell.appendChild(downloadButton);

            row.appendChild(nameCell);
            row.appendChild(sizeCell);
            row.appendChild(dateCell);
            row.appendChild(actionCell);

            table.appendChild(row);

        });

        status.textContent = `${data.reports.length} report(s) found.`;

    } catch (error) {

        console.error(error);
        status.textContent = error.message;

    }

}


// ==========================================
// 4. VIEW REPORT DIRECTLY FROM DYNAMODB
// ==========================================

async function viewReport(filename) {

    try {

        // Request report records from API Gateway
        const response = await fetch(
            `${API_BASE_URL}/reports/${encodeURIComponent(filename)}/records`
        );

        if (!response.ok) {
            throw new Error("Could not retrieve report records.");
        }

        const data = await response.json();

        displayReport(data.records, filename);

    } catch (error) {

        console.error(error);
        alert(error.message);

    }

}


// ==========================================
// 5. DISPLAY REPORT IN WEBSITE POPUP
// ==========================================

function displayReport(records, filename) {

    // Remove previous popup if it exists
    const oldModal = document.getElementById("reportModal");

    if (oldModal) {
        oldModal.remove();
    }

    const modal = document.createElement("div");
    modal.id = "reportModal";

    Object.assign(modal.style, {
        position: "fixed",
        inset: "0",
        background: "rgba(0, 0, 0, 0.65)",
        zIndex: "9999",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "20px"
    });

    const panel = document.createElement("div");

    Object.assign(panel.style, {
        background: "#ffffff",
        color: "#222222",
        width: "100%",
        maxWidth: "1000px",
        maxHeight: "85vh",
        overflow: "auto",
        padding: "25px",
        borderRadius: "10px",
        boxSizing: "border-box"
    });

    const heading = document.createElement("h2");
    heading.textContent = "Inventory Report";

    const reportName = document.createElement("p");
    reportName.textContent = filename;
    reportName.style.wordBreak = "break-all";

    const closeButton = document.createElement("button");
    closeButton.textContent = "Close";

    closeButton.addEventListener("click", () => {
        modal.remove();
    });

    const count = document.createElement("p");
    count.textContent = `Total Products: ${records.length}`;

    const table = document.createElement("table");

    Object.assign(table.style, {
        width: "100%",
        borderCollapse: "collapse",
        marginTop: "15px"
    });

    const headers = [
        "Product ID",
        "Product Name",
        "Expiry Date",
        "Quantity",
        "Status"
    ];

    const thead = document.createElement("thead");
    const headerRow = document.createElement("tr");

    headers.forEach(header => {

        const th = document.createElement("th");
        th.textContent = header;

        Object.assign(th.style, {
            border: "1px solid #dddddd",
            padding: "10px",
            background: "#f1f3f5",
            textAlign: "left"
        });

        headerRow.appendChild(th);

    });

    thead.appendChild(headerRow);
    table.appendChild(thead);

    const tbody = document.createElement("tbody");

    records.forEach(record => {

        const row = document.createElement("tr");

        const values = [
            record.product_id,
            record.product_name,
            record.expiry_date,
            record.quantity,
            record.status
        ];

        values.forEach(value => {

            const cell = document.createElement("td");
            cell.textContent = value ?? "";

            Object.assign(cell.style, {
                border: "1px solid #dddddd",
                padding: "10px"
            });

            row.appendChild(cell);

        });

        tbody.appendChild(row);

    });

    table.appendChild(tbody);

    panel.appendChild(heading);
    panel.appendChild(reportName);
    panel.appendChild(count);
    panel.appendChild(table);
    panel.appendChild(closeButton);

    modal.appendChild(panel);
    document.body.appendChild(modal);

}


// ==========================================
// 6. DOWNLOAD REPORT
// ==========================================

async function downloadReport(filename) {

    try {

        const response = await fetch(
            `${API_BASE_URL}/reports/${encodeURIComponent(filename)}`
        );

        if (!response.ok) {
            throw new Error("Could not generate download link.");
        }

        const data = await response.json();

        const link = document.createElement("a");
        link.href = data.downloadUrl;
        link.download = data.filename;

        document.body.appendChild(link);
        link.click();
        link.remove();

    } catch (error) {

        console.error(error);
        alert(error.message);

    }

}


// ==========================================
// 7. LOAD LATEST REPORT STATISTICS
// ==========================================

async function loadLatestReportStats(reports) {

    const totalElement = document.getElementById("totalProducts");
    const expiredElement = document.getElementById("expiredCount");
    const expiringElement = document.getElementById("expiringCount");
    const safeElement = document.getElementById("safeCount");

    if (!reports || reports.length === 0) {

        totalElement.textContent = 0;
        expiredElement.textContent = 0;
        expiringElement.textContent = 0;
        safeElement.textContent = 0;

        return;
    }

    try {

        const latestReport = [...reports].sort(
            (a, b) => new Date(b.lastModified) - new Date(a.lastModified)
        )[0];

        const urlResponse = await fetch(
            `${API_BASE_URL}/reports/${encodeURIComponent(latestReport.filename)}`
        );

        if (!urlResponse.ok) {
            throw new Error("Could not get report download URL.");
        }

        const urlData = await urlResponse.json();

        const csvResponse = await fetch(urlData.downloadUrl);

        if (!csvResponse.ok) {
            throw new Error("Could not read inventory report.");
        }

        const csvText = await csvResponse.text();

        const rows = csvText.split(/\r?\n/).slice(1).filter(row => row.trim());

        let expired = 0;
        let expiring = 0;
        let safe = 0;

        rows.forEach(row => {

            const status = row.split(",").pop().replace(/"/g, "").trim();

            if (status === "Expired") expired++;
            else if (status === "Expiring") expiring++;
            else if (status === "Safe") safe++;

        });

        totalElement.textContent = rows.length;
        expiredElement.textContent = expired;
        expiringElement.textContent = expiring;
        safeElement.textContent = safe;

    } catch (error) {

        console.error("Statistics error:", error);

    }

}


// ==========================================
// 8. REFRESH REPORTS
// ==========================================

document.getElementById("refreshBtn").addEventListener("click", loadReports);


// ==========================================
// 9. INITIALIZE DASHBOARD
// ==========================================

loadReports();
