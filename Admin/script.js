/* ==========================================================
   PawHaven admin - script.js

   One file for all five pages. Each page has its own section
   and only runs when that page's main element exists.
   All data below is sample data written in this file.
   ========================================================== */


/* ==========================================================
   1. Helpers
   ========================================================== */

// Makes a div with a class name (and optional text)
function createElement(className, text) {
    const element = document.createElement("div");
    element.className = className;

    if (text !== undefined) {
        element.textContent = text;
    }

    return element;
}

function sum(numbers) {
    return numbers.reduce((total, number) => total + number, 0);
}

function formatNumber(number) {
    return number.toLocaleString("en-US");
}

function formatToday() {
    return new Date().toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric"
    });
}

function shuffle(list) {
    const copy = list.slice();

    for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
    }

    return copy;
}


/* ---------- Toast message ---------- */

let toastTimer;

function showToast(message) {
    let toast = document.querySelector(".toast");

    if (!toast) {
        toast = createElement("toast");
        document.body.appendChild(toast);
    }

    toast.textContent = message;
    toast.classList.add("toast-show");

    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
        toast.classList.remove("toast-show");
    }, 2500);
}


/* ---------- Downloads ---------- */

function downloadFile(fileName, blob) {
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = fileName;

    document.body.appendChild(link);
    link.click();
    link.remove();

    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

function csvCell(value) {
    const text = String(value);

    if (/[",\n]/.test(text)) {
        return '"' + text.replace(/"/g, '""') + '"';
    }

    return text;
}

function makeCsvBlob(rows) {
    const text = rows
        .map(row => row.map(csvCell).join(","))
        .join("\n");

    return new Blob(["\uFEFF" + text], { type: "text/csv;charset=utf-8" });
}

// Builds a very simple one-page PDF from a list of text lines
function makePdfBlob(lines) {
    const clean = text => text
        .replace(/[–—]/g, "-")
        .replace(/·/g, "|")
        .replace(/[^\x20-\x7E]/g, "")
        .replace(/[()\\]/g, "\\$&");

    let stream = "BT /F1 12 Tf 50 780 Td 18 TL\n";

    lines.forEach(line => {
        stream += "(" + clean(line) + ") Tj T*\n";
    });

    stream += "ET";

    const objects = [
        "<< /Type /Catalog /Pages 2 0 R >>",
        "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
        "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 5 0 R /Resources << /Font << /F1 4 0 R >> >> >>",
        "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
        "<< /Length " + stream.length + " >>\nstream\n" + stream + "\nendstream"
    ];

    let pdf = "%PDF-1.4\n";
    const offsets = [];

    objects.forEach((body, index) => {
        offsets.push(pdf.length);
        pdf += (index + 1) + " 0 obj\n" + body + "\nendobj\n";
    });

    const xrefStart = pdf.length;

    pdf += "xref\n0 6\n0000000000 65535 f \n";
    offsets.forEach(offset => {
        pdf += String(offset).padStart(10, "0") + " 00000 n \n";
    });
    pdf += "trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n" + xrefStart + "\n%%EOF";

    return new Blob([pdf], { type: "application/pdf" });
}


/* ---------- Dropdowns (the fake select boxes made of divs) ---------- */

function closeAllDropdowns() {
    document.querySelectorAll(".dropdown-open").forEach(box => {
        box.classList.remove("dropdown-open");
    });
}

document.addEventListener("click", closeAllDropdowns);

function setupDropdown(box, options, onChange) {
    const textElement = box.querySelector(".field-text, .filter-text");
    const menu = createElement("dropdown-menu");

    box.classList.add("dropdown");

    options.forEach(option => {
        const item = createElement("dropdown-item", option);

        item.addEventListener("click", event => {
            event.stopPropagation();
            textElement.textContent = option;
            closeAllDropdowns();

            if (onChange) {
                onChange(option);
            }
        });

        menu.appendChild(item);
    });

    box.appendChild(menu);

    box.addEventListener("click", event => {
        event.stopPropagation();

        const wasOpen = box.classList.contains("dropdown-open");
        closeAllDropdowns();

        if (!wasOpen) {
            box.classList.add("dropdown-open");
        }
    });

    return {
        getValue: () => textElement.textContent,
        setValue: value => { textElement.textContent = value; }
    };
}


/* ==========================================================
   2. Shared adoption data (used by statistics and reports)
   ========================================================== */

const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun"];

const monthNames = ["January", "February", "March", "April", "May", "June"];

const adoptionData = {
    "All shelters": [142, 168, 194, 216, 242, 286],
    "Happy Tails Shelter": [21, 25, 29, 32, 36, 43],
    "Paws & Hearts": [18, 21, 24, 27, 30, 34],
    "Second Chance Rescue": [16, 19, 22, 25, 28, 32]
};

const shelterRates = {
    "Happy Tails Shelter": 84,
    "Paws & Hearts": 81,
    "Second Chance Rescue": 79
};

const shelterPets = {
    "Happy Tails Shelter": 86,
    "Paws & Hearts": 64,
    "Second Chance Rescue": 72
};

// One date range can be written in different ways on different pages
const periods = [
    {
        short: "Jan – Jun 2026",
        range: "1 Jan 2026 – 30 Jun 2026",
        pdfRange: "1 Jan – 30 Jun 2026",
        long: "1 January – 30 June 2026",
        months: "January–June 2026",
        from: 0,
        to: 5,
        rate: 78,
        days: 18
    },
    {
        short: "Jan – Mar 2026",
        range: "1 Jan 2026 – 31 Mar 2026",
        pdfRange: "1 Jan – 31 Mar 2026",
        long: "1 January – 31 March 2026",
        months: "January–March 2026",
        from: 0,
        to: 2,
        rate: 72,
        days: 21
    },
    {
        short: "Apr – Jun 2026",
        range: "1 Apr 2026 – 30 Jun 2026",
        pdfRange: "1 Apr – 30 Jun 2026",
        long: "1 April – 30 June 2026",
        months: "April–June 2026",
        from: 3,
        to: 5,
        rate: 83,
        days: 16
    }
];

const shelterOptions = ["All shelters", "Happy Tails Shelter", "Paws & Hearts", "Second Chance Rescue"];

function findPeriod(text) {
    return periods.find(period => {
        return text === period.short || text === period.range || text === period.pdfRange;
    });
}

// All the numbers for one date range + one shelter choice
function getSummary(period, shelterName) {
    const monthly = adoptionData[shelterName].slice(period.from, period.to + 1);
    const total = sum(monthly);
    const dogs = Math.round(total * 0.615);
    const cats = Math.round(total * 0.308);
    const isAll = shelterName === "All shelters";

    return {
        monthly: monthly,
        monthLabels: months.slice(period.from, period.to + 1),
        firstMonth: period.from,
        total: total,
        dogs: dogs,
        cats: cats,
        others: total - dogs - cats,
        rate: isAll ? period.rate : shelterRates[shelterName],
        days: period.days,
        activeShelters: isAll ? 21 : 1
    };
}

function getPercent(count, total) {
    return (count / total * 100).toFixed(1);
}

// Finds the strongest month and compares it with the month before
function getFinding(summary) {
    const max = Math.max(...summary.monthly);
    const index = summary.monthly.indexOf(max);
    const finding = {
        max: max,
        monthName: monthNames[summary.firstMonth + index],
        percent: null,
        previousName: ""
    };

    if (index > 0) {
        const previous = summary.monthly[index - 1];
        finding.percent = ((max - previous) / previous * 100).toFixed(1);
        finding.previousName = monthNames[summary.firstMonth + index - 1];
    }

    return finding;
}

function drawBarChart(chart, labelBox, values, labels) {
    const max = Math.max(...values);

    chart.innerHTML = "";
    labelBox.innerHTML = "";

    values.forEach((value, index) => {
        const column = createElement("bar-column");
        const bar = createElement("bar");

        bar.style.height = Math.round(value / max * 191) + "px";

        if (value === max) {
            bar.classList.add("bar-highlight");
        }

        column.appendChild(createElement("bar-value", value));
        column.appendChild(bar);
        chart.appendChild(column);

        labelBox.appendChild(createElement("bar-label", labels[index]));
    });
}


/* ==========================================================
   3. Page: Manage shelters
   ========================================================== */

const regionCities = {
    Oregon: "Portland",
    Washington: "Seattle",
    California: "Sacramento",
    Colorado: "Denver"
};

const regionList = Object.keys(regionCities);

const managerNames = ["Sarah Mitchell", "David Chen", "Maria Lopez", "James Carter", "Aisha Khan", "Tom Becker"];

const joinedMonths = ["January", "March", "May", "July", "September", "November"];

function createShelter(id, name, pets, capacity, status, region, email) {
    const slug = name.toLowerCase().replace(/[^a-z]/g, "");

    return {
        id: id,
        name: name,
        pets: pets,
        capacity: capacity,
        status: status,
        region: region,
        location: regionCities[region] + ", " + region,
        manager: managerNames[(id - 1) % managerNames.length],
        email: email || "hello@" + slug + ".org",
        joined: joinedMonths[(id - 1) % joinedMonths.length] + " 2025"
    };
}

function buildShelterData() {
    const list = [
        createShelter(1, "Happy Tails Shelter", 86, 100, "Active", "Oregon", "hello@happytails.org"),
        createShelter(2, "Paws & Hearts", 64, 80, "Active", "Washington"),
        createShelter(3, "Second Chance Rescue", 72, 90, "Active", "California"),
        createShelter(4, "Rescue Hall", 48, 60, "Active", "Colorado"),
        createShelter(5, "Safe Paws", 0, 50, "Pending", "Oregon")
    ];

    // [name, pets, status]
    const others = [
        ["Bright Paws", 30],
        ["Whisker Haven", 25],
        ["Furry Friends Home", 22],
        ["Sunny Meadow Rescue", 18],
        ["Hope Animal Shelter", 20],
        ["Loving Paws", 24],
        ["Golden Leash Rescue", 19],
        ["Forever Home Pets", 16],
        ["Tail Waggers", 28],
        ["Cedar Creek Shelter", 21],
        ["Little Paws Sanctuary", 17],
        ["Riverside Rescue", 23],
        ["Pine Valley Animal Care", 15],
        ["Harbor Pet Haven", 26],
        ["Maple Street Shelter", 14],
        ["Willow Pet Rescue", 20],
        ["Starlight Pets", 22],
        ["Oakwood Animal Home", 18, "Inactive"],
        ["Kindred Paws", 0, "Pending"]
    ];

    others.forEach((item, index) => {
        const pets = item[1];
        const status = item[2] || "Active";
        const capacity = pets === 0 ? 50 : Math.ceil((pets + 8) / 10) * 10;

        list.push(createShelter(6 + index, item[0], pets, capacity, status, regionList[index % 4]));
    });

    return list;
}

function setupManageShelters() {
    const shelters = buildShelterData();
    const pageSize = 5;

    const state = {
        selectedId: 1,
        search: "",
        status: "All statuses",
        region: "Region",
        tab: "all",
        page: 1
    };

    // Directory (left card)
    const directoryCard = document.querySelector(".two-column-shelters .card");
    const directorySubtitle = directoryCard.querySelector(".card-subtitle");
    const searchInput = directoryCard.querySelector(".search-input");
    const filterBoxes = directoryCard.querySelectorAll(".filter-select");
    const tabs = directoryCard.querySelectorAll(".tab");
    const pagination = directoryCard.querySelector(".pagination");
    const paginationText = directoryCard.querySelector(".pagination-text");
    const pageNumbers = directoryCard.querySelector(".page-numbers");

    // Stat cards
    const statValues = document.querySelectorAll(".stats-grid .stat-value");

    // Details (right card)
    const detailsCard = document.querySelectorAll(".two-column-shelters > .card")[1];
    const detailName = detailsCard.querySelector(".detail-name");
    const detailMeta = detailsCard.querySelector(".detail-meta");
    const detailBoxes = detailsCard.querySelectorAll(".field-box");
    const capacityText = detailsCard.querySelector(".detail-capacity-text");
    const capacityFill = detailsCard.querySelector(".progress-fill");
    const deactivateButton = detailsCard.querySelectorAll(".detail-buttons .button")[0];
    const saveButton = detailsCard.querySelectorAll(".detail-buttons .button")[1];
    const addButton = document.querySelector(".page-header .button");

    // The four detail boxes can be typed into
    detailBoxes.forEach(box => {
        box.contentEditable = "true";
        box.classList.add("field-box-editable");
    });

    function getSelected() {
        return shelters.find(shelter => shelter.id === state.selectedId);
    }

    function getFiltered() {
        return shelters.filter(shelter => {
            const matchesSearch = shelter.name.toLowerCase().includes(state.search.toLowerCase());
            const matchesStatus = state.status === "All statuses" || shelter.status === state.status;
            const matchesRegion = state.region === "Region" || state.region === "All regions" || shelter.region === state.region;
            const matchesTab = state.tab === "all" || shelter.status === "Pending";

            return matchesSearch && matchesStatus && matchesRegion && matchesTab;
        });
    }

    function renderStats() {
        const active = shelters.filter(shelter => shelter.status === "Active").length;
        const pending = shelters.filter(shelter => shelter.status === "Pending").length;

        statValues[0].textContent = shelters.length;
        statValues[1].textContent = active;
        statValues[2].textContent = pending;
        statValues[3].textContent = sum(shelters.map(shelter => shelter.pets));

        directorySubtitle.textContent = shelters.length + " registered shelters";
        tabs[0].textContent = "All shelters " + shelters.length;
        tabs[1].textContent = "Pending approval " + pending;
    }

    function renderRows() {
        const filtered = getFiltered();
        const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));

        if (state.page > totalPages) {
            state.page = totalPages;
        }

        const start = (state.page - 1) * pageSize;
        const visible = filtered.slice(start, start + pageSize);

        // Remove old rows and messages
        directoryCard.querySelectorAll(".table-row, .empty-message").forEach(row => row.remove());

        if (visible.length === 0) {
            directoryCard.insertBefore(createElement("empty-message", "No shelters found"), pagination);
        }

        visible.forEach(shelter => {
            const row = createElement("table-row table-row-selectable shelter-columns");
            const badge = createElement("badge badge-" + shelter.status.toLowerCase(), shelter.status);
            const statusCell = createElement("cell");
            const actionText = shelter.status === "Pending" ? "Review" : "Manage";

            if (shelter.id === state.selectedId) {
                row.classList.add("table-row-active");
            }

            statusCell.appendChild(badge);

            row.appendChild(createElement("cell cell-bold", shelter.name));
            row.appendChild(createElement("cell", shelter.pets === 0 ? "—" : shelter.pets));
            row.appendChild(createElement("cell", shelter.pets + " / " + shelter.capacity));
            row.appendChild(statusCell);
            row.appendChild(createElement("cell cell-link", actionText));

            row.addEventListener("click", () => {
                state.selectedId = shelter.id;
                renderRows();
                renderDetails();
            });

            directoryCard.insertBefore(row, pagination);
        });

        // Pagination text and numbers
        if (filtered.length === 0) {
            paginationText.textContent = "Showing 0 of 0 shelters";
        } else {
            paginationText.textContent = "Showing " + (start + 1) + "–" + (start + visible.length) + " of " + filtered.length + " shelters";
        }

        pageNumbers.innerHTML = "";

        const previous = createElement("page-number", "←");
        previous.addEventListener("click", () => goToPage(state.page - 1, totalPages));
        pageNumbers.appendChild(previous);

        for (let number = 1; number <= totalPages; number++) {
            const item = createElement("page-number", number);

            if (number === state.page) {
                item.classList.add("page-number-active");
            }

            item.addEventListener("click", () => goToPage(number, totalPages));
            pageNumbers.appendChild(item);
        }

        const next = createElement("page-number", "→");
        next.addEventListener("click", () => goToPage(state.page + 1, totalPages));
        pageNumbers.appendChild(next);
    }

    function goToPage(number, totalPages) {
        if (number < 1 || number > totalPages) {
            return;
        }

        state.page = number;
        renderRows();
    }

    function renderDetails() {
        const shelter = getSelected();
        const code = "SH-" + String(shelter.id).padStart(3, "0");
        const percent = Math.min(100, Math.round(shelter.pets / shelter.capacity * 100));

        detailName.textContent = shelter.name;
        detailMeta.textContent = code + " · Joined " + shelter.joined;

        detailBoxes[0].textContent = shelter.name;
        detailBoxes[1].textContent = shelter.email;
        detailBoxes[2].textContent = shelter.location;
        detailBoxes[3].textContent = shelter.manager;

        capacityText.textContent = shelter.pets + " of " + shelter.capacity + " spaces occupied";
        capacityFill.style.width = percent + "%";

        if (shelter.status === "Active") {
            deactivateButton.textContent = "Deactivate";
        } else if (shelter.status === "Inactive") {
            deactivateButton.textContent = "Activate";
        } else {
            deactivateButton.textContent = "Approve";
        }
    }

    function renderAll() {
        renderStats();
        renderRows();
        renderDetails();
    }

    // Search box
    searchInput.addEventListener("input", () => {
        state.search = searchInput.value.trim();
        state.page = 1;
        renderRows();
    });

    // Status and region dropdowns
    const statusDropdown = setupDropdown(filterBoxes[0], ["All statuses", "Active", "Pending", "Inactive"], value => {
        state.status = value;
        state.page = 1;
        renderRows();
    });

    const regionDropdown = setupDropdown(filterBoxes[1], ["All regions"].concat(regionList), value => {
        state.region = value;
        state.page = 1;
        renderRows();
    });

    // Tabs
    tabs.forEach((tab, index) => {
        tab.addEventListener("click", () => {
            tabs.forEach(item => item.classList.remove("tab-active"));
            tab.classList.add("tab-active");

            state.tab = index === 0 ? "all" : "pending";
            state.page = 1;
            renderRows();
        });
    });

    // Save changes
    saveButton.addEventListener("click", () => {
        const shelter = getSelected();
        const location = detailBoxes[2].textContent.trim();
        const region = location.split(",")[1];

        shelter.name = detailBoxes[0].textContent.trim() || shelter.name;
        shelter.email = detailBoxes[1].textContent.trim() || shelter.email;
        shelter.location = location || shelter.location;
        shelter.manager = detailBoxes[3].textContent.trim() || shelter.manager;

        if (region) {
            shelter.region = region.trim();
        }

        renderAll();
        showToast("Changes saved");
    });

    // Deactivate / Activate / Approve
    deactivateButton.addEventListener("click", () => {
        const shelter = getSelected();

        if (shelter.status === "Active") {
            shelter.status = "Inactive";
            showToast(shelter.name + " deactivated");
        } else {
            shelter.status = "Active";
            showToast(shelter.name + " is now active");
        }

        renderAll();
    });

    // Add shelter
    addButton.addEventListener("click", () => {
        const id = Math.max(...shelters.map(shelter => shelter.id)) + 1;
        const shelter = createShelter(id, "New shelter " + id, 0, 50, "Pending", "Oregon");

        shelter.joined = new Date().toLocaleDateString("en-US", { month: "long", year: "numeric" });
        shelters.push(shelter);

        // Clear filters so the new shelter is visible
        state.search = "";
        state.tab = "all";
        state.selectedId = id;
        searchInput.value = "";
        statusDropdown.setValue("All statuses");
        regionDropdown.setValue("Region");
        state.status = "All statuses";
        state.region = "Region";
        tabs.forEach(item => item.classList.remove("tab-active"));
        tabs[0].classList.add("tab-active");
        state.page = Math.ceil(shelters.length / pageSize);

        renderAll();
        detailBoxes[0].focus();
        showToast("New shelter added. Edit its details and save.");
    });

    renderAll();
}


/* ==========================================================
   4. Page: Adoption statistics
   ========================================================== */

function setupAdoptionStatistics() {
    const filterBoxes = document.querySelectorAll(".page-filters .filter-select");
    const statCards = document.querySelectorAll(".stats-grid .stat-card");
    const chartSubtitle = document.querySelector(".two-column-stats .card .card-subtitle");
    const barChart = document.querySelector(".bar-chart");
    const barLabels = document.querySelector(".bar-labels");
    const speciesItems = document.querySelectorAll(".species-item");
    const performanceRows = document.querySelectorAll(".table-row.performance-columns");
    const insightText = document.querySelector(".insight-text");
    const insightStrong = document.querySelector(".insight-strong");
    const exportButton = document.querySelector(".page-header .button");

    const originalNotes = Array.from(statCards, card => card.querySelector(".stat-note").textContent);

    const periodDropdown = setupDropdown(filterBoxes[0], periods.map(period => period.short), update);
    const shelterDropdown = setupDropdown(filterBoxes[1], shelterOptions, update);

    function getCurrent() {
        return {
            period: findPeriod(periodDropdown.getValue()),
            shelterName: shelterDropdown.getValue()
        };
    }

    function update() {
        const current = getCurrent();
        const summary = getSummary(current.period, current.shelterName);
        const isDefault = current.period === periods[0] && current.shelterName === "All shelters";

        // Stat cards
        const values = [
            formatNumber(summary.total),
            summary.rate + "%",
            summary.days + " days",
            summary.activeShelters
        ];

        statCards.forEach((card, index) => {
            const note = card.querySelector(".stat-note");

            card.querySelector(".stat-value").textContent = values[index];

            if (isDefault) {
                note.textContent = originalNotes[index];
            } else if (index === 3) {
                note.textContent = current.shelterName === "All shelters" ? "Across the platform" : "Selected shelter";
            } else {
                note.textContent = "For the selected filters";
            }
        });

        // Bar chart
        chartSubtitle.textContent = "Completed adoptions · " + current.period.months;
        drawBarChart(barChart, barLabels, summary.monthly, summary.monthLabels);

        // Species bars
        const species = [summary.dogs, summary.cats, summary.others];

        speciesItems.forEach((item, index) => {
            const percent = getPercent(species[index], summary.total);

            item.querySelector(".species-value").textContent = species[index] + " · " + percent + "%";
            item.querySelector(".progress-fill").style.width = percent + "%";
        });

        // Shelter performance table
        performanceRows.forEach((row, index) => {
            const name = shelterOptions[index + 1];
            const adoptions = sum(adoptionData[name].slice(current.period.from, current.period.to + 1));
            const cells = row.querySelectorAll(".cell");

            cells[1].textContent = adoptions;
            cells[2].textContent = shelterRates[name] + "%";

            const hideRow = current.shelterName !== "All shelters" && current.shelterName !== name;
            row.classList.toggle("hidden", hideRow);
        });

        // Insight card
        const finding = getFinding(summary);

        insightText.textContent = finding.max + " pets found homes in " + finding.monthName + " — the strongest month in this period.";

        if (finding.percent) {
            insightStrong.textContent = "That is " + finding.percent + "% more than " + finding.previousName + ".";
        } else {
            insightStrong.textContent = "";
        }
    }

    exportButton.addEventListener("click", () => {
        const current = getCurrent();
        const summary = getSummary(current.period, current.shelterName);

        const rows = [
            ["Period", current.period.long],
            ["Shelters", current.shelterName],
            ["Completed adoptions", summary.total],
            ["Adoption rate", summary.rate + "%"],
            ["Average time to adopt", summary.days + " days"],
            [],
            ["Month", "Adoptions"]
        ];

        summary.monthLabels.forEach((month, index) => {
            rows.push([month, summary.monthly[index]]);
        });

        rows.push([], ["Species", "Adoptions"], ["Dogs", summary.dogs], ["Cats", summary.cats], ["Other pets", summary.others]);

        downloadFile("pawhaven-adoption-statistics.csv", makeCsvBlob(rows));
        showToast("Statistics exported");
    });
}


/* ==========================================================
   5. Shared report builders (used by both reports pages)
   ========================================================== */

function getReportStats(type, summary, shelterName) {
    const isAll = shelterName === "All shelters";

    if (type === "Shelter activity") {
        return [
            [isAll ? "648" : String(shelterPets[shelterName]), "Pets in care"],
            [String(summary.activeShelters), "Shelters reporting"],
            [isAll ? "2" : "0", "Pending approval"]
        ];
    }

    if (type === "Species breakdown") {
        return [
            [formatNumber(summary.dogs), "Dogs adopted"],
            [formatNumber(summary.cats), "Cats adopted"],
            [formatNumber(summary.others), "Other pets adopted"]
        ];
    }

    return [
        [formatNumber(summary.total), "Completed adoptions"],
        [summary.rate + "%", "Adoption rate"],
        [String(summary.activeShelters), "Active shelters"]
    ];
}

function getReportBlob(type, period, shelterName, format) {
    const summary = getSummary(period, shelterName);
    const stats = getReportStats(type, summary, shelterName);

    if (format === "CSV") {
        const rows = [
            ["Report", type],
            ["Period", period.long],
            ["Scope", shelterName],
            []
        ];

        stats.forEach(stat => rows.push([stat[1], stat[0].replace(/,/g, "")]));
        rows.push([], ["Month", "Adoptions"]);
        summary.monthLabels.forEach((month, index) => rows.push([month, summary.monthly[index]]));

        return makeCsvBlob(rows);
    }

    const lines = ["PawHaven - " + type, period.long + " | " + shelterName, ""];

    stats.forEach(stat => lines.push(stat[1] + ": " + stat[0]));
    lines.push("", "Monthly completed adoptions");
    summary.monthLabels.forEach((month, index) => lines.push(month + ": " + summary.monthly[index]));

    return makePdfBlob(lines);
}

function downloadReport(type, period, shelterName, format) {
    const fileName = "pawhaven-" + type.toLowerCase().replace(/\s+/g, "-") + "." + format.toLowerCase();

    downloadFile(fileName, getReportBlob(type, period, shelterName, format));
}


/* ==========================================================
   6. Page: Reports (PDF / CSV)
   ========================================================== */

function setupReports() {
    const formCard = document.querySelector(".two-column-reports .card");
    const fieldBoxes = formCard.querySelectorAll(".field-box");
    const radioBoxes = formCard.querySelectorAll(".radio-box");
    const generateButton = formCard.querySelector(".button-full");

    const previewTitle = document.querySelector(".preview-title");
    const previewMeta = document.querySelector(".preview-meta");
    const previewValues = document.querySelectorAll(".preview-stat-value");
    const previewLabels = document.querySelectorAll(".preview-stat-label");
    const previewStatus = document.querySelector(".preview-status");

    const tableHead = document.querySelector(".report-columns.table-head");

    let format = "PDF";

    const typeDropdown = setupDropdown(fieldBoxes[0], ["Adoption summary", "Shelter activity", "Species breakdown"], updatePreview);
    const periodDropdown = setupDropdown(fieldBoxes[1], periods.map(period => period.range), updatePreview);
    const shelterDropdown = setupDropdown(fieldBoxes[2], shelterOptions, updatePreview);

    function getCurrent() {
        return {
            type: typeDropdown.getValue(),
            period: findPeriod(periodDropdown.getValue()),
            shelterName: shelterDropdown.getValue()
        };
    }

    function updatePreview() {
        const current = getCurrent();
        const summary = getSummary(current.period, current.shelterName);
        const stats = getReportStats(current.type, summary, current.shelterName);

        previewTitle.textContent = current.type;
        previewMeta.textContent = current.period.long + " · " + current.shelterName;

        stats.forEach((stat, index) => {
            previewValues[index].textContent = stat[0];
            previewLabels[index].textContent = stat[1];
        });

        previewStatus.textContent = "Ready to generate";
    }

    // PDF / CSV choice
    radioBoxes.forEach((box, index) => {
        box.addEventListener("click", () => {
            radioBoxes.forEach(item => {
                item.querySelector(".radio-dot").classList.remove("radio-dot-selected");
            });

            box.querySelector(".radio-dot").classList.add("radio-dot-selected");
            format = index === 0 ? "PDF" : "CSV";
        });
    });

    // Download links in the recent reports table
    function connectDownload(row, type, period, shelterName, rowFormat) {
        row.querySelector(".cell-link").addEventListener("click", () => {
            downloadReport(type, period, shelterName, rowFormat);
            showToast("Downloading " + type + " (" + rowFormat + ")");
        });
    }

    document.querySelectorAll(".report-columns.table-row").forEach(row => {
        const cells = row.querySelectorAll(".cell");
        const period = findPeriod(cells[1].textContent) || periods[0];

        connectDownload(row, cells[0].textContent, period, "All shelters", cells[3].textContent);
    });

    // Generate report
    generateButton.addEventListener("click", () => {
        const current = getCurrent();
        const row = createElement("table-row report-columns");

        row.appendChild(createElement("cell cell-bold", current.type));
        row.appendChild(createElement("cell", current.period.short));
        row.appendChild(createElement("cell", formatToday()));
        row.appendChild(createElement("cell", format));
        row.appendChild(createElement("cell cell-link", "Download ↓"));

        tableHead.insertAdjacentElement("afterend", row);
        connectDownload(row, current.type, current.period, current.shelterName, format);

        // Keep the list to the latest 5 reports
        const rows = document.querySelectorAll(".report-columns.table-row");

        if (rows.length > 5) {
            rows[rows.length - 1].remove();
        }

        previewStatus.textContent = "Report generated · " + format;
        showToast("Report generated. Use Download to save it.");
    });
}


/* ==========================================================
   7. Page: Adoption reports (PDF preview)
   ========================================================== */

function setupPdfReports() {
    const formCard = document.querySelector(".two-column-pdf .card");
    const fieldBoxes = formCard.querySelectorAll(".field-box");
    const checkboxRows = formCard.querySelectorAll(".checkbox-row");
    const downloadButton = formCard.querySelector(".button-full");
    const recentCard = document.querySelectorAll(".left-column .card")[1];

    const status = document.querySelector(".pdf-panel-status");
    const meta = document.querySelector(".pdf-paper .preview-meta");
    const statsBox = document.querySelector(".pdf-stats");
    const statValues = document.querySelectorAll(".pdf-stat-value");
    const statLabels = document.querySelectorAll(".pdf-stat .preview-stat-label");
    const sectionTitles = document.querySelectorAll(".pdf-section-title");
    const miniChart = document.querySelector(".mini-chart");
    const miniLabels = document.querySelector(".mini-labels");
    const speciesRows = document.querySelectorAll(".pdf-species-row");
    const note = document.querySelector(".pdf-note");
    const noteTitle = document.querySelector(".pdf-note-title");
    const noteText = document.querySelector(".pdf-note-text");
    const footerText = document.querySelector(".pdf-footer-text");

    const checks = [true, true];

    const periodDropdown = setupDropdown(fieldBoxes[1], periods.map(period => period.pdfRange), updatePreview);
    const shelterDropdown = setupDropdown(fieldBoxes[2], shelterOptions, updatePreview);
    setupDropdown(fieldBoxes[0], ["Adoption summary"], updatePreview);

    function getCurrent() {
        return {
            period: findPeriod(periodDropdown.getValue()),
            shelterName: shelterDropdown.getValue()
        };
    }

    function drawMiniChart(values, labels) {
        const max = Math.max(...values);

        miniChart.innerHTML = "";
        miniLabels.innerHTML = "";

        values.forEach((value, index) => {
            const column = createElement("mini-column");
            const bar = createElement("mini-bar");

            bar.style.height = Math.round(value / max * 70) + "px";

            if (value === max) {
                bar.classList.add("mini-bar-highlight");
            }

            column.appendChild(createElement("mini-value", value));
            column.appendChild(bar);
            miniChart.appendChild(column);

            miniLabels.appendChild(createElement("mini-label", labels[index]));
        });
    }

    function updatePreview() {
        const current = getCurrent();
        const summary = getSummary(current.period, current.shelterName);
        const stats = getReportStats("Adoption summary", summary, current.shelterName);
        const finding = getFinding(summary);

        meta.textContent = current.shelterName + " · " + current.period.long;

        stats.forEach((stat, index) => {
            statValues[index].textContent = stat[0];
            statLabels[index].textContent = stat[1].replace("Completed adoptions", "Adoptions");
        });

        drawMiniChart(summary.monthly, summary.monthLabels);

        const species = [summary.dogs, summary.cats, summary.others];

        speciesRows.forEach((row, index) => {
            row.querySelector(".pdf-species-number").textContent = species[index];
            row.querySelector(".pdf-species-percent").textContent = getPercent(species[index], summary.total) + "%";
        });

        noteTitle.textContent = finding.monthName + " was the strongest month: " + finding.max + " pets found homes.";
        noteText.textContent = finding.percent ? finding.percent + "% more adoptions than " + finding.previousName + "." : "";

        footerText.textContent = "Example data · Generated " + formatToday();
    }

    function updateSections() {
        const showMetrics = checks[0];
        const showSpecies = checks[1];

        [statsBox, sectionTitles[0], miniChart, miniLabels].forEach(element => {
            element.classList.toggle("hidden", !showMetrics);
        });

        [sectionTitles[1], note].concat(Array.from(speciesRows)).forEach(element => {
            element.classList.toggle("hidden", !showSpecies);
        });

        status.textContent = (showMetrics || showSpecies) ? "Ready · 1 page" : "Select what to include";
    }

    // Checkboxes
    checkboxRows.forEach((row, index) => {
        row.addEventListener("click", () => {
            checks[index] = !checks[index];
            row.querySelector(".checkbox").classList.toggle("checkbox-off", !checks[index]);
            updateSections();
        });
    });

    // Download a PDF with only the chosen sections
    function makePdf(period, shelterName) {
        const summary = getSummary(period, shelterName);
        const stats = getReportStats("Adoption summary", summary, shelterName);
        const finding = getFinding(summary);
        const lines = ["PawHaven - Adoption summary", period.long + " | " + shelterName, ""];

        if (checks[0]) {
            stats.forEach(stat => lines.push(stat[1] + ": " + stat[0]));
            lines.push("", "Monthly completed adoptions");
            summary.monthLabels.forEach((month, index) => lines.push(month + ": " + summary.monthly[index]));
            lines.push("");
        }

        if (checks[1]) {
            lines.push("By species");
            lines.push("Dogs: " + summary.dogs + " (" + getPercent(summary.dogs, summary.total) + "%)");
            lines.push("Cats: " + summary.cats + " (" + getPercent(summary.cats, summary.total) + "%)");
            lines.push("Other pets: " + summary.others + " (" + getPercent(summary.others, summary.total) + "%)");
            lines.push("", finding.monthName + " was the strongest month: " + finding.max + " pets found homes.");
        }

        return makePdfBlob(lines);
    }

    function connectRecentDownload(item, period, shelterName) {
        item.querySelector(".cell-link").addEventListener("click", () => {
            downloadFile("pawhaven-adoption-summary.pdf", makePdf(period, shelterName));
            showToast("Downloading PDF");
        });
    }

    recentCard.querySelectorAll(".recent-item").forEach(item => {
        const dateText = item.querySelector(".recent-date").textContent.split(" · ")[0];
        const period = findPeriod(dateText) || periods[0];

        connectRecentDownload(item, period, "All shelters");
    });

    downloadButton.addEventListener("click", () => {
        if (!checks[0] && !checks[1]) {
            showToast("Select at least one section to include");
            return;
        }

        const current = getCurrent();
        const item = createElement("recent-item");
        const info = createElement("recent-info");

        info.appendChild(createElement("recent-name", "Adoption summary"));
        info.appendChild(createElement("recent-date", current.period.short + " · " + formatToday()));
        item.appendChild(info);
        item.appendChild(createElement("cell-link", "↓ PDF"));

        recentCard.querySelector(".card-title").insertAdjacentElement("afterend", item);
        connectRecentDownload(item, current.period, current.shelterName);

        // Keep the list to the latest 3 PDFs
        const items = recentCard.querySelectorAll(".recent-item");

        if (items.length > 3) {
            items[items.length - 1].remove();
        }

        downloadFile("pawhaven-adoption-summary.pdf", makePdf(current.period, current.shelterName));
        showToast("PDF downloaded");
    });

    updatePreview();
    updateSections();
}


/* ==========================================================
   8. Page: Quiz questions
   ========================================================== */

// The first answer of each question is the correct one
// (the answers are shuffled when the quiz is generated)
const quizBank = {
    "Responsible pet ownership": [
        {
            question: "What should you prepare before bringing a pet home?",
            answers: ["A safe space, food and basic supplies", "Only a collar and a few toys", "Nothing — decide after the pet arrives"]
        },
        {
            question: "How should you introduce a pet to a new home?",
            answers: ["Give them a quiet space and time to settle", "Invite a large group to welcome them", "Let them explore outdoors unsupervised"]
        },
        {
            question: "What is part of responsible long-term pet care?",
            answers: ["Routine veterinary care and daily enrichment", "Visiting a vet only in an emergency", "Skipping exercise when life gets busy"]
        },
        {
            question: "Why should pets be microchipped and wear ID tags?",
            answers: ["So they can be returned if they get lost", "So they never need vaccines", "So they stop needing exercise"]
        },
        {
            question: "What should you consider before adopting a pet?",
            answers: ["Your time, budget and living space", "Only how cute the pet looks", "Whether friends own the same pet"]
        }
    ],
    "Feeding and nutrition": [
        {
            question: "How often should an adult dog usually be fed?",
            answers: ["Two measured meals a day", "Only once every few days", "Whenever it begs"]
        },
        {
            question: "Which food is unsafe for dogs and cats?",
            answers: ["Chocolate", "Plain cooked chicken", "Their regular pet food"]
        },
        {
            question: "How much fresh water should a pet have?",
            answers: ["Clean water available all day", "Water only at meal times", "Water only after exercise"]
        },
        {
            question: "What is a safe way to change a pet's food?",
            answers: ["Mix the new food in slowly over several days", "Switch completely in one meal", "Stop feeding for a day first"]
        },
        {
            question: "Why is it helpful to measure food portions?",
            answers: ["It helps keep a healthy weight", "It makes the food run out faster", "Pets should never eat treats"]
        }
    ],
    "Pet health and safety": [
        {
            question: "How often should a healthy adult pet see a vet?",
            answers: ["At least once a year for a check-up", "Only if it stops eating for a month", "Never, if it looks fine"]
        },
        {
            question: "What is a sign a pet may need a vet?",
            answers: ["Sudden changes in eating, energy or behavior", "Sleeping after a long walk", "Wagging or purring at its owner"]
        },
        {
            question: "What helps keep pets safe at home?",
            answers: ["Keeping medicines and cleaners out of reach", "Leaving cleaners on the floor", "Letting pets chew any household item"]
        },
        {
            question: "Why are vaccinations important?",
            answers: ["They protect pets from serious diseases", "They replace regular food", "They make pets grow bigger"]
        },
        {
            question: "What should you do on hot days?",
            answers: ["Give shade and water, and never leave pets in a car", "Walk the pet at midday", "Leave the pet in a parked car for a moment"]
        }
    ]
};

// The three questions shown when the page first opens
const startingQuestions = [
    {
        question: "What should you prepare before bringing a pet home?",
        options: ["A safe space, food and basic supplies", "Only a collar and a few toys", "Nothing — decide after the pet arrives"],
        correct: 0
    },
    {
        question: "How should you introduce a pet to a new home?",
        options: ["Invite a large group to welcome them", "Give them a quiet space and time to settle", "Let them explore outdoors unsupervised"],
        correct: 1
    },
    {
        question: "What is part of responsible long-term pet care?",
        options: ["Visiting a vet only in an emergency", "Skipping exercise when life gets busy", "Routine veterinary care and daily enrichment"],
        correct: 2
    }
];

function setupQuizQuestions() {
    const settingsCard = document.querySelector(".two-column-quiz .card");
    const fieldBoxes = settingsCard.querySelectorAll(".field-box");
    const generateButton = settingsCard.querySelector(".button-full");

    const questionsCard = document.querySelector(".right-column .card");
    const subtitle = questionsCard.querySelector(".card-subtitle");
    const draftLabel = questionsCard.querySelector(".draft-label");
    const reviewNote = questionsCard.querySelector(".review-note");
    const regenerateButton = document.querySelectorAll(".quiz-footer .button")[0];
    const saveButton = document.querySelectorAll(".quiz-footer .button")[1];
    const bankButton = document.querySelector(".page-header .button");

    let questions = startingQuestions;
    let bank = [];

    try {
        bank = JSON.parse(localStorage.getItem("pawhavenQuestionBank")) || [];
    } catch (error) {
        bank = [];
    }

    const topicDropdown = setupDropdown(fieldBoxes[0], Object.keys(quizBank));
    const petDropdown = setupDropdown(fieldBoxes[1], ["Dogs and cats", "Dogs", "Cats"]);
    const difficultyDropdown = setupDropdown(fieldBoxes[2], ["Beginner", "Intermediate", "Advanced"]);
    const formatDropdown = setupDropdown(fieldBoxes[3], ["Multiple choice"]);
    const numberDropdown = setupDropdown(fieldBoxes[4], ["3", "4", "5"]);

    function buildQuestionCard(item, index) {
        const card = createElement("question-card");
        const top = createElement("question-top");
        const title = createElement("question-title", item.question);
        const editLink = createElement("question-edit", "Edit");

        top.appendChild(createElement("question-number", String(index + 1).padStart(2, "0")));
        top.appendChild(title);
        top.appendChild(editLink);
        card.appendChild(top);

        const optionRows = item.options.map((text, optionIndex) => {
            const row = createElement("option");
            const left = createElement("option-left");

            left.appendChild(createElement("option-letter", String.fromCharCode(65 + optionIndex)));
            left.appendChild(createElement("option-text", text));
            row.appendChild(left);

            // Clicking an option makes it the correct answer
            row.addEventListener("click", () => {
                if (card.classList.contains("question-card-editing")) {
                    return;
                }

                item.correct = optionIndex;
                markCorrect(optionRows, item.correct);
            });

            card.appendChild(row);
            return row;
        });

        markCorrect(optionRows, item.correct);

        // Edit / Done
        editLink.addEventListener("click", () => {
            const isEditing = card.classList.toggle("question-card-editing");
            const editableParts = [title].concat(optionRows.map(row => row.querySelector(".option-text")));

            editableParts.forEach(part => {
                part.contentEditable = isEditing ? "true" : "false";
                part.classList.toggle("editing-text", isEditing);
            });

            editLink.textContent = isEditing ? "Done" : "Edit";

            // When done, copy the typed text back into the question
            if (!isEditing) {
                item.question = title.textContent.trim() || item.question;
                item.options = optionRows.map(row => row.querySelector(".option-text").textContent.trim());
            }
        });

        return card;
    }

    function markCorrect(optionRows, correctIndex) {
        optionRows.forEach((row, index) => {
            const tag = row.querySelector(".option-tag");

            row.classList.toggle("option-correct", index === correctIndex);

            if (index === correctIndex && !tag) {
                row.appendChild(createElement("option-tag", "Correct"));
            }

            if (index !== correctIndex && tag) {
                tag.remove();
            }
        });
    }

    function render() {
        questionsCard.querySelectorAll(".question-card").forEach(card => card.remove());

        questions.forEach((item, index) => {
            questionsCard.insertBefore(buildQuestionCard(item, index), reviewNote);
        });

        const count = questions.length;

        subtitle.textContent = count + " questions · " + difficultyDropdown.getValue() + " · " + formatDropdown.getValue();
        reviewNote.textContent = "Review all " + count + " questions before saving.";
        saveButton.textContent = "Save " + count + " questions to bank";
        draftLabel.textContent = "Draft · Not published";
    }

    function generate() {
        const entries = quizBank[topicDropdown.getValue()];
        const count = Number(numberDropdown.getValue());

        questions = shuffle(entries).slice(0, count).map(entry => {
            const options = shuffle(entry.answers);

            return {
                question: entry.question,
                options: options,
                correct: options.indexOf(entry.answers[0])
            };
        });

        render();
        showToast(count + " questions generated");
    }

    generateButton.addEventListener("click", generate);
    regenerateButton.addEventListener("click", generate);

    saveButton.addEventListener("click", () => {
        if (questionsCard.querySelector(".question-card-editing")) {
            showToast("Finish editing (press Done) before saving");
            return;
        }

        questions.forEach(item => {
            bank.push({
                question: item.question,
                options: item.options.slice(),
                correct: item.correct,
                topic: topicDropdown.getValue()
            });
        });

        try {
            localStorage.setItem("pawhavenQuestionBank", JSON.stringify(bank));
        } catch (error) {
            // Saving to the browser is optional, so ignore errors
        }

        draftLabel.textContent = "Saved to question bank";
        showToast(questions.length + " questions saved to the question bank");
    });

    bankButton.addEventListener("click", () => {
        showToast("Question bank: " + bank.length + " saved questions");
    });

    render();
}


/* ==========================================================
   9. Start the right section for the current page
   ========================================================== */

document.addEventListener("DOMContentLoaded", () => {
    if (document.querySelector(".shelter-columns")) {
        setupManageShelters();
    }

    if (document.querySelector(".performance-columns")) {
        setupAdoptionStatistics();
    }

    if (document.querySelector(".two-column-reports")) {
        setupReports();
    }

    if (document.querySelector(".two-column-pdf")) {
        setupPdfReports();
    }

    if (document.querySelector(".two-column-quiz")) {
        setupQuizQuestions();
    }
});
