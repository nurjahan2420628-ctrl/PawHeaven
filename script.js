/* =========================================================
   PawHaven - script.js
   One file for every page. Each "set up" function first checks
   that its page's elements exist, so there are no errors on
   the other pages.

   There is no server, so "saving" and "submitting" use
   localStorage (storage inside this browser only).
   ========================================================= */

/* ---------- Pet information ---------- */

// Extra details that are not written on the pet cards.
// "miles" for Lily and Biscuit, and the pet IDs after Cookie, are sample values.
const PETS = {
  Cookie: { type: "Dogs", miles: 4, id: "#PET-001", breed: "Golden Retriever", details: "2 years · Male" },
  Lily: { type: "Cats", miles: 12, id: "#PET-002", breed: "Domestic Shorthair", details: "1 year · Female" },
  Biscuit: { type: "Dogs", miles: 35, id: "#PET-003", breed: "French Bulldog", details: "3 years · Male" },
  Leo: { type: "Cats", miles: 4, id: "#PET-004", breed: "Domestic Shorthair", details: "8 months · Male" }
};

const MONTHS = ["January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December"];


/* ---------- Helper functions ---------- */

// Save a value in the browser. try/catch stops errors if storage is blocked.
function saveData(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (error) {
    return false;
  }
}

// Read a saved value. Returns null if nothing was saved.
function loadData(key) {
  try {
    return JSON.parse(localStorage.getItem(key));
  } catch (error) {
    return null;
  }
}

// Show a feedback message under an element, using your existing "note" style.
function showMessage(afterElement, text) {
  let message = document.getElementById("form-message");

  if (!message) {
    message = document.createElement("p");
    message.id = "form-message";
    message.className = "note";
    message.setAttribute("role", "status");
    afterElement.insertAdjacentElement("afterend", message);
  }

  message.textContent = text;
}

// The text of the selected radio button in a group.
function getAnswer(groupName) {
  const checked = document.querySelector('input[name="' + groupName + '"]:checked');

  if (checked) {
    return checked.parentElement.textContent.trim();
  }
  return "";
}

// Select the radio button whose label has this text.
function chooseAnswer(groupName, answerText) {
  const radios = document.querySelectorAll('input[name="' + groupName + '"]');

  radios.forEach(function (radio) {
    if (radio.parentElement.textContent.trim() === answerText) {
      radio.checked = true;
    }
  });
}

// Show basic details about a pet (there is no separate profile page).
function showProfile(name) {
  const pet = PETS[name];
  alert(name + "\n" + pet.breed + " · " + pet.details +
    "\nHappy Tails Shelter · " + pet.miles + " miles away\nPet ID: " + pet.id);
}

// Has the saved eligibility quiz been finished and passed?
// If the quiz was never changed, we use the completed answers shown in the design.
function getQuizResult() {
  const answers = loadData("pawhavenQuiz");

  if (!answers) {
    return "passed";
  }
  if (answers.includes("")) {
    return "incomplete";
  }
  if (answers[0] === "No" || answers[1] === "I need permission" ||
      answers[2] === "Not yet" || answers[3] === "Less than 1 hour") {
    return "not-yet";
  }
  return "passed";
}


/* ---------- Sidebar (all pages) ---------- */

function setupSidebar() {
  let currentPage = window.location.pathname.split("/").pop();

  if (currentPage === "") {
    currentPage = "index.html";
  }
  // The stay page belongs to the "Pet boarding" menu item.
  if (currentPage === "boarding-stay.html") {
    currentPage = "boarding.html";
  }

  const links = document.querySelectorAll(".sidebar nav a");

  links.forEach(function (link) {
    // Some pages have href="#" for Pet boarding, so fix it here.
    if (link.textContent.trim() === "Pet boarding") {
      link.setAttribute("href", "boarding.html");
    }

    if (link.getAttribute("href") === currentPage) {
      link.classList.add("active");
      link.setAttribute("aria-current", "page");
    } else {
      link.classList.remove("active");
      link.removeAttribute("aria-current");
    }
  });

  const logo = document.querySelector(".logo");
  if (logo) {
    logo.setAttribute("href", "index.html");
  }

  const help = document.querySelector(".help");
  if (help) {
    help.addEventListener("click", function (event) {
      event.preventDefault();
      alert("Help & support\n\nThis demo has no support service yet. For questions about a pet, contact Happy Tails Shelter.");
    });
  }
}


/* ---------- Browse pets (index.html) ---------- */

function setupBrowsePage() {
  const form = document.querySelector(".filters");
  if (!form) {
    return;
  }

  const locationInput = document.getElementById("location");
  const distanceSelect = document.getElementById("distance");
  const typeSelect = document.getElementById("type");
  const ageSelect = document.getElementById("age");
  const statusSelect = document.getElementById("status");
  const resetButton = document.querySelector(".reset");
  const searchInput = document.querySelector('.toolbar input[type="search"]');
  const sortSelect = document.querySelector(".toolbar select");
  const grid = document.querySelector(".grid");
  const countText = document.querySelector(".summary span");
  const statusText = document.querySelector(".summary small");
  const cards = Array.from(document.querySelectorAll(".card")); // original order

  // Message shown when nothing matches.
  const emptyMessage = document.createElement("p");
  emptyMessage.className = "note";
  emptyMessage.textContent = "No pets match your search. Try changing or resetting the filters.";

  // The filters currently in use. They change only on "Apply filters".
  let filters = {};

  function readFilters() {
    filters = {
      location: locationInput.value.trim(),
      miles: parseInt(distanceSelect.value.replace("Within ", ""), 10),
      type: typeSelect.value,
      age: ageSelect.value,
      status: statusSelect.value
    };
  }

  // "8 months" becomes about 0.67, "2 years" becomes 2.
  function getAgeInYears(card) {
    const text = card.querySelector(".meta").textContent;
    const number = parseInt(text, 10);

    if (text.includes("month")) {
      return number / 12;
    }
    return number;
  }

  function cardMatches(card) {
    const name = card.querySelector("h3").textContent;
    const breed = card.querySelector("p").textContent;
    const status = card.querySelector(".badge").textContent.trim();
    const age = getAgeInYears(card);
    const search = searchInput.value.trim().toLowerCase();
    const place = filters.location.toLowerCase();

    // All sample pets are in Portland.
    if (place !== "" && !"portland, or".includes(place)) {
      return false;
    }
    if (PETS[name].miles > filters.miles) {
      return false;
    }
    if (filters.type !== "All pets" && PETS[name].type !== filters.type) {
      return false;
    }
    if (filters.age === "Under 1 year" && age >= 1) {
      return false;
    }
    if (filters.age === "1–3 years" && (age < 1 || age > 3)) {
      return false;
    }
    if (filters.age === "4+ years" && age < 4) {
      return false;
    }
    if (filters.status !== "All statuses" && status !== filters.status) {
      return false;
    }
    if (!name.toLowerCase().includes(search) && !breed.toLowerCase().includes(search)) {
      return false;
    }
    return true;
  }

  function updateCards() {
    let count = 0;

    cards.forEach(function (card) {
      if (cardMatches(card)) {
        card.hidden = false;
        count = count + 1;
      } else {
        card.hidden = true;
      }
    });

    let place = filters.location.split(",")[0];
    if (place === "") {
      place = "Portland";
    }

    if (count === 1) {
      countText.textContent = "1 pet near " + place;
    } else {
      countText.textContent = count + " pets near " + place;
    }

    if (filters.status === "All statuses") {
      statusText.textContent = "Showing all care statuses";
    } else {
      statusText.textContent = "Showing: " + filters.status;
    }

    if (count === 0) {
      grid.appendChild(emptyMessage);
    } else {
      emptyMessage.remove();
    }
  }

  function sortCards() {
    const sorted = cards.slice(); // copy, so the original order is kept

    if (sortSelect.value === "Name A–Z") {
      sorted.sort(function (first, second) {
        const firstName = first.querySelector("h3").textContent;
        const secondName = second.querySelector("h3").textContent;
        return firstName.localeCompare(secondName);
      });
    }

    // Adding an element again moves it to the end.
    sorted.forEach(function (card) {
      grid.appendChild(card);
    });
  }

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    readFilters();
    updateCards();
  });

  resetButton.addEventListener("click", function (event) {
    event.preventDefault();
    form.reset();
    searchInput.value = "";
    readFilters();
    updateCards();
  });

  searchInput.addEventListener("input", updateCards);
  sortSelect.addEventListener("change", sortCards);

  cards.forEach(function (card) {
    card.querySelector(".card-head a").addEventListener("click", function (event) {
      event.preventDefault();
      showProfile(card.querySelector("h3").textContent);
    });
  });

  readFilters();
  sortCards();
  updateCards();
}


/* ---------- Eligibility quiz (quiz.html) ---------- */

function setupQuizPage() {
  const quiz = document.getElementById("quiz");
  if (!quiz) {
    return;
  }

  const groups = ["q1", "q2", "q3", "q4", "q5"];
  const progressBar = document.querySelector(".progress progress");
  const progressText = document.querySelector(".progress span");
  const tag = document.querySelector(".complete .tag");
  const title = document.querySelector(".complete h2");
  const description = document.querySelector(".complete h2 + p");
  const resultButton = document.querySelector(".complete .button");
  const dates = document.querySelector(".dates");
  const retakeButton = document.querySelector(".retake");

  const originalDescription = description.textContent;

  function getAllAnswers() {
    return groups.map(getAnswer);
  }

  function showLastCompleted() {
    const date = loadData("pawhavenQuizDate");
    if (date) {
      dates.firstChild.textContent = "Last completed: " + date;
    }
  }

  function updateResult() {
    const answers = getAllAnswers();
    let answered = 0;

    answers.forEach(function (answer) {
      if (answer !== "") {
        answered = answered + 1;
      }
    });

    progressBar.value = answered;

    if (answered < 5) {
      progressText.textContent = answered + " of 5 answered · In progress";
      tag.textContent = "QUIZ IN PROGRESS";
      title.textContent = "Keep going.";
      description.textContent = "Answer all five questions to see your result.";
      resultButton.textContent = "View my recommendations →";
      return;
    }

    progressText.textContent = "5 of 5 answered · Completed";
    tag.textContent = "QUIZ COMPLETE";

    // Collect the reasons why the answers do not pass yet.
    const reasons = [];
    if (answers[0] === "No") {
      reasons.push("adopters must be at least 18");
    }
    if (answers[1] === "I need permission") {
      reasons.push("you need permission to keep a pet at home");
    }
    if (answers[2] === "Not yet") {
      reasons.push("a care budget is needed");
    }
    if (answers[3] === "Less than 1 hour") {
      reasons.push("pets need more than 1 hour a day");
    }

    if (reasons.length === 0) {
      title.textContent = "Ready for the next step.";
      description.textContent = originalDescription;
      resultButton.textContent = "View my recommendations →";
    } else {
      title.textContent = "Not quite ready yet.";
      description.textContent = "Before applying: " + reasons.join("; ") + ".";
      resultButton.textContent = "Browse all pets →";
    }
  }

  // Runs when the user changes something.
  function saveAndUpdate() {
    const answers = getAllAnswers();
    saveData("pawhavenQuiz", answers);

    if (!answers.includes("")) {
      const today = new Date();
      saveData("pawhavenQuizDate",
        today.getDate() + " " + MONTHS[today.getMonth()] + " " + today.getFullYear());
      showLastCompleted();
    }
    updateResult();
  }

  // Put back the saved answers.
  const saved = loadData("pawhavenQuiz");
  if (saved) {
    for (let i = 0; i < groups.length; i++) {
      const radios = document.querySelectorAll('input[name="' + groups[i] + '"]');
      radios.forEach(function (radio) {
        radio.checked = radio.parentElement.textContent.trim() === saved[i];
      });
    }
  }

  quiz.addEventListener("change", saveAndUpdate);

  // Your HTML already unchecks the answers. This updates the progress afterwards.
  retakeButton.addEventListener("click", saveAndUpdate);

  resultButton.addEventListener("click", function (event) {
    const result = getQuizResult();

    if (result === "incomplete") {
      event.preventDefault();
      alert("Please answer all five questions first.");
    } else if (result === "not-yet") {
      event.preventDefault();
      window.location.href = "index.html";
    }
  });

  showLastCompleted();
  updateResult();
}


/* ---------- Recommended for you (recommended.html) ---------- */

function setupRecommendedPage() {
  const list = document.querySelector(".matches");
  if (!list) {
    return;
  }

  const answers = loadData("pawhavenQuiz");
  const result = getQuizResult();
  const summary = document.querySelector(".home-summary .tag + p");

  // Update the summary line from the quiz answers.
  if (result === "incomplete") {
    summary.textContent = "Finish the eligibility quiz to update your profile";
  } else if (answers) {
    let home = "Pet-friendly home";
    let time = "2–4 hours of daily care";
    let pets = "One resident dog";

    if (answers[1] === "I need permission") {
      home = "Home permission needed";
    }
    if (answers[3] === "Less than 1 hour") {
      time = "Less than 1 hour of daily care";
    }
    if (answers[4] === "No other pets") {
      pets = "No other pets";
      // The tips are about meeting a resident dog, so hide them.
      document.querySelectorAll(".match .tip").forEach(function (tip) {
        tip.hidden = true;
      });
    }
    summary.textContent = home + "  ·  " + time + "  ·  " + pets;
  }

  const cards = document.querySelectorAll(".match");

  cards.forEach(function (card) {
    const name = card.querySelector("h2").textContent;
    const profileButton = card.querySelector(".match-actions .outline");
    const applyButton = card.querySelector(".match-actions .button");

    if (result !== "passed") {
      card.querySelector(".why-text").textContent =
        "Complete the eligibility quiz successfully before applying.";
    }

    profileButton.addEventListener("click", function (event) {
      event.preventDefault();
      showProfile(name);
    });

    applyButton.addEventListener("click", function (event) {
      event.preventDefault();

      if (getQuizResult() === "passed") {
        window.location.href = "applications.html?pet=" + name;
      } else {
        alert("Please complete the eligibility quiz before applying.");
        window.location.href = "quiz.html";
      }
    });
  });

  // Show the personality match first.
  const match = loadData("pawhavenMatch");
  if (match && match.name === "Leo") {
    list.prepend(cards[1]);
    cards[1].querySelector("h3").textContent = "A good place to start";
    cards[0].querySelector("h3").textContent = "Another companion to consider";
  }
}


/* ---------- Personality matching (matching.html) ---------- */

// Only the two "Available" pets can be suggested.
const MATCHES = {
  Cookie: {
    image: "assets/cookie.png",
    alt: "Cookie, Golden Retriever",
    info: "Golden Retriever · 2 years · Male",
    text: "Friendly, playful and always ready for a walk.",
    fit: "A social companion for your daily routine.",
    button: "Meet Buddy →",
    reasons: ["✓ Enjoys walks and shared playtime", "✓ Gets along with other dogs"],
    warning: "A supervised introduction with Olive and a shelter conversation are still essential."
  },
  Leo: {
    image: "assets/leo.png",
    alt: "Leo, Domestic Shorthair",
    info: "Domestic Shorthair · 8 months · Male",
    text: "Curious, gentle and happy to curl up close by.",
    fit: "A cozy companion for a calmer routine.",
    button: "Meet Leo →",
    reasons: ["✓ Enjoys quiet time and indoor play", "✓ Comfortable with a more independent routine"],
    warning: "Ask the shelter about other pets. A shelter conversation is still essential."
  }
};

// Each answer gives points to one or both pets.
const POINTS = {
  "Walks & relaxed play": { Cookie: 2, Leo: 0 },
  "Quiet & cozy": { Cookie: 0, Leo: 2 },
  "Always on an adventure": { Cookie: 2, Leo: 0 },
  "Friendly & social": { Cookie: 2, Leo: 0 },
  "More independent": { Cookie: 0, Leo: 2 },
  "A constant companion": { Cookie: 2, Leo: 0 },
  "Some experience": { Cookie: 1, Leo: 1 },
  "First-time owner": { Cookie: 0, Leo: 1 },
  "Very experienced": { Cookie: 1, Leo: 0 },
  "One friendly dog": { Cookie: 2, Leo: 0 },
  "No other pets": { Cookie: 1, Leo: 1 },
  "Cats or other pets": { Cookie: 0, Leo: 2 }
};

function setupMatchingPage() {
  const card = document.querySelector(".suggested");
  if (!card) {
    return;
  }

  const form = document.querySelector(".apply-layout form");
  const actions = form.querySelector(".actions");
  const profileText = document.querySelector(".profile .note");
  const meetButton = card.querySelector(".button");
  const groups = ["p1", "p2", "p3", "p4"];

  function showMatch(name) {
    const match = MATCHES[name];
    const image = card.querySelector("img");
    const notes = card.querySelectorAll(".note");
    const reasons = document.querySelectorAll(".reasons li");

    image.src = match.image;
    image.alt = match.alt;
    card.querySelector("h2").textContent = name;
    notes[0].textContent = match.info;
    card.querySelector(".note + p").textContent = match.text;
    notes[1].textContent = match.fit;
    meetButton.textContent = match.button;
    reasons[0].textContent = match.reasons[0];
    reasons[1].textContent = match.reasons[1];
    document.querySelector(".reasons .note").textContent = match.warning;
  }

  function findBestMatch(answers) {
    let cookieScore = 0;
    let leoScore = 0;

    answers.forEach(function (answer) {
      cookieScore = cookieScore + POINTS[answer].Cookie;
      leoScore = leoScore + POINTS[answer].Leo;
    });

    if (leoScore > cookieScore) {
      return "Leo";
    }
    return "Cookie";
  }

  form.addEventListener("change", function () {
    profileText.textContent = "4 preferences selected · Click “Update my matches” to apply";
  });

  form.addEventListener("submit", function (event) {
    event.preventDefault();

    const answers = groups.map(getAnswer);
    const name = findBestMatch(answers);

    showMatch(name);
    saveData("pawhavenMatch", { name: name, answers: answers });
    profileText.textContent = "4 preferences selected · Separate from your eligibility quiz";
    showMessage(actions, "Matches updated. Your suggested match is " + name + ".");
  });

  // The reset button puts the radio buttons back by itself.
  form.addEventListener("reset", function () {
    showMatch("Cookie");
    saveData("pawhavenMatch", null);
    profileText.textContent = "4 preferences selected · Separate from your eligibility quiz";
    showMessage(actions, "Preferences reset.");
  });

  meetButton.addEventListener("click", function (event) {
    event.preventDefault();
    showProfile(card.querySelector("h2").textContent);
  });

  // Put back the last saved preferences.
  const saved = loadData("pawhavenMatch");
  if (saved) {
    for (let i = 0; i < groups.length; i++) {
      chooseAnswer(groups[i], saved.answers[i]);
    }
    showMatch(saved.name);
  }
}


/* ---------- Adoption application (applications.html) ---------- */

function setupApplicationPage() {
  const section = document.querySelector(".application");
  if (!section) {
    return;
  }

  const form = section.closest("form");
  const actions = form.querySelector(".actions");
  const draftButton = actions.querySelector(".outline");
  const submitButton = actions.querySelector(".button");
  const checkbox = form.querySelector('input[type="checkbox"]');
  const fields = form.querySelectorAll('input:not([type="checkbox"]), textarea');
  const textarea = form.querySelector("textarea");
  const details = document.querySelectorAll(".pet dd");
  const quizText = details[0];
  const statusText = details[1];
  const lastStep = document.querySelector(".steps li:last-child");

  // Which pet? For example: applications.html?pet=Leo
  let petName = new URLSearchParams(window.location.search).get("pet");
  if (petName !== "Leo") {
    petName = "Cookie";
  }
  const storageKey = "pawhavenApplication" + petName;

  if (petName === "Leo") {
    const image = document.querySelector(".pet img");
    image.src = "assets/leo.png";
    image.alt = "Leo, Domestic Shorthair";
    document.querySelector(".title-row h1").textContent = "Apply to adopt Leo";
    document.querySelector(".pet h2").textContent = "Leo";
    document.querySelector(".pet .note").firstChild.textContent = "Domestic Shorthair · 8 months · Male";
    document.querySelector(".pet small").textContent = "Pet ID: " + PETS.Leo.id;
    document.querySelector(".why").firstChild.textContent = "Why would Leo be a good fit?";
    document.querySelector(".next li:last-child").textContent = "Meet Leo and discuss the next steps.";
    textarea.value = "";
    textarea.defaultValue = "";
  }

  // Show the real quiz status.
  const quizResult = getQuizResult();
  if (quizResult === "incomplete") {
    quizText.textContent = "Incomplete";
  } else if (quizResult === "not-yet") {
    quizText.textContent = "Not passed";
  }

  // Check one field and give the browser an error message if it is wrong.
  function checkField(field) {
    const value = field.value.trim();
    let error = "";

    if (value === "") {
      error = "Please fill in this field.";
    } else if (field.type === "email") {
      const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailPattern.test(value)) {
        error = "Please enter a valid email, like name@example.com.";
      }
    } else if (field.type === "tel") {
      if (!isValidPhone(value)) {
        error = "Please enter a valid phone number (7 to 15 digits).";
      }
    } else if (field === textarea && value.length < 20) {
      error = "Please write at least 20 characters.";
    }

    field.setCustomValidity(error);
  }

  function showSubmitted() {
    statusText.textContent = "Submitted";
    statusText.classList.remove("draft");
    lastStep.textContent = "✓ Review & submit";
    draftButton.disabled = true;
    submitButton.disabled = true;
    checkbox.disabled = true;
    fields.forEach(function (field) {
      field.readOnly = true;
    });
  }

  function saveApplication(status) {
    const values = [];
    fields.forEach(function (field) {
      values.push(field.value);
    });
    return saveData(storageKey, { status: status, values: values, confirmed: checkbox.checked });
  }

  // Put back a saved draft or submitted application.
  const saved = loadData(storageKey);
  if (saved) {
    for (let i = 0; i < fields.length; i++) {
      fields[i].value = saved.values[i];
    }
    checkbox.checked = saved.confirmed;
    if (saved.status === "Submitted") {
      showSubmitted();
      showMessage(actions, "This application has already been submitted.");
    }
  }

  fields.forEach(function (field) {
    checkField(field);
    field.addEventListener("input", function () {
      checkField(field);
    });
  });

  draftButton.addEventListener("click", function () {
    if (saveApplication("Draft")) {
      showMessage(actions, "Draft saved in this browser.");
    } else {
      showMessage(actions, "Your browser blocked saving, so the draft was not kept.");
    }
  });

  // The browser only fires "submit" when every field is valid.
  form.addEventListener("submit", function (event) {
    event.preventDefault();

    if (getQuizResult() !== "passed") {
      showMessage(actions, "Please complete the eligibility quiz successfully before submitting.");
      return;
    }

    saveApplication("Submitted");
    showSubmitted();
    showMessage(actions, "Application submitted! (Demo: nothing was sent to a real shelter.)");
  });

  // "Edit" jumps to the home & care fields.
  document.querySelector(".section-head a").addEventListener("click", function (event) {
    event.preventDefault();
    const housing = document.querySelectorAll(".application .fields")[1].querySelector("input");
    housing.focus();
    housing.select();
  });

  // There is no list page, so show the statuses in a message.
  document.querySelector(".title-row .outline").addEventListener("click", function (event) {
    event.preventDefault();
    const cookie = loadData("pawhavenApplicationCookie");
    const leo = loadData("pawhavenApplicationLeo");
    let text = "My applications\n\nCookie: ";

    if (cookie) {
      text = text + cookie.status;
    } else {
      text = text + "Draft";
    }
    if (leo) {
      text = text + "\nLeo: " + leo.status;
    }
    alert(text);
  });
}

function isValidPhone(value) {
  const allowedCharacters = /^\+?[0-9 ()-]+$/;
  const digits = value.replace(/[^0-9]/g, "");
  return allowedCharacters.test(value) && digits.length >= 7 && digits.length <= 15;
}


/* ---------- Pet boarding form (boarding.html) ---------- */

// Turns "20 November 2026" into a date. Returns null if it is not a real date.
function parseDate(text) {
  const parts = text.trim().split(/\s+/);
  if (parts.length !== 3) {
    return null;
  }

  const day = Number(parts[0]);
  const year = Number(parts[2]);
  let month = -1;

  // Accept full or short month names: "November" or "Nov".
  for (let i = 0; i < MONTHS.length; i++) {
    const fullName = MONTHS[i].toLowerCase();
    const typed = parts[1].toLowerCase();
    if (typed === fullName || typed === fullName.slice(0, 3)) {
      month = i;
    }
  }

  if (month === -1 || !Number.isInteger(day) || !Number.isInteger(year) || year < 2000) {
    return null;
  }

  const date = new Date(Date.UTC(year, month, day));
  // Catches impossible dates such as 31 November.
  if (date.getUTCDate() !== day) {
    return null;
  }
  return date;
}

// Example: "20 Nov 2026"
function shortDate(date) {
  return date.getUTCDate() + " " + MONTHS[date.getUTCMonth()].slice(0, 3) + " " + date.getUTCFullYear();
}

function countNights(start, end) {
  const oneDay = 1000 * 60 * 60 * 24;
  return Math.round((end - start) / oneDay);
}

function nightsText(nights) {
  if (nights === 1) {
    return "1 night";
  }
  return nights + " nights";
}

function setupBoardingPage() {
  const form = document.getElementById("boarding-form");
  if (!form) {
    return;
  }

  const elements = form.elements;
  const actions = document.querySelector(".bd-actions");
  const summary = document.querySelectorAll(".bd-summary dd");
  const fileName = document.querySelector(".bd-file-name");
  const fileMeta = document.querySelector(".bd-file-meta");
  const statusText = summary[4];
  const fieldNames = ["pet", "shelter", "dropoff", "pickup", "reason",
    "contact", "instructions", "emergency_name", "emergency_phone"];
  let recordName = "Cookie-vaccination-record.pdf";

  function setStatus(text) {
    statusText.textContent = text;
    if (text === "Submitted") {
      statusText.classList.remove("bd-pending");
    } else {
      statusText.classList.add("bd-pending");
    }
  }

  function showRecord(name, note) {
    recordName = name;
    fileName.textContent = "✓\u00a0 " + name;
    fileMeta.textContent = note;
  }

  function updateSummary() {
    const start = parseDate(elements.dropoff.value);
    const end = parseDate(elements.pickup.value);

    summary[0].textContent = elements.shelter.value;

    if (start) {
      summary[1].textContent = shortDate(start);
    } else {
      summary[1].textContent = "—";
    }
    if (end) {
      summary[2].textContent = shortDate(end);
    } else {
      summary[2].textContent = "—";
    }

    const duration = summary[3].querySelector("strong");
    if (start && end && end > start) {
      duration.textContent = nightsText(countNights(start, end));
    } else {
      duration.textContent = "—";
    }
  }

  // Set error messages for the fields that need checking.
  function checkForm() {
    const start = parseDate(elements.dropoff.value);
    const end = parseDate(elements.pickup.value);
    const example = "Use a real date like 20 November 2026.";

    elements.dropoff.setCustomValidity("");
    elements.pickup.setCustomValidity("");
    elements.contact.setCustomValidity("");
    elements.emergency_phone.setCustomValidity("");
    elements.emergency_name.setCustomValidity("");
    elements.instructions.setCustomValidity("");

    if (!start) {
      elements.dropoff.setCustomValidity(example);
    }
    if (!end) {
      elements.pickup.setCustomValidity(example);
    } else if (start && end <= start) {
      elements.pickup.setCustomValidity("Pick-up must be after drop-off.");
    }
    if (!isValidPhone(elements.contact.value.trim())) {
      elements.contact.setCustomValidity("Please enter a valid phone number.");
    }
    if (!isValidPhone(elements.emergency_phone.value.trim())) {
      elements.emergency_phone.setCustomValidity("Please enter a valid phone number.");
    }
    if (elements.emergency_name.value.trim() === "") {
      elements.emergency_name.setCustomValidity("Please enter an emergency contact name.");
    }
    if (elements.instructions.value.trim() === "") {
      elements.instructions.setCustomValidity("Please add feeding and care instructions.");
    }
  }

  function getFormData() {
    const data = { record: recordName };
    fieldNames.forEach(function (name) {
      data[name] = elements[name].value;
    });
    data.careChanged = elements.instructions.value !== elements.instructions.defaultValue;
    return data;
  }

  function handleChange() {
    checkForm();
    updateSummary();
    setStatus("Not submitted");
  }

  form.addEventListener("input", handleChange);

  elements.record.addEventListener("change", function () {
    const file = elements.record.files[0];
    if (!file) {
      return;
    }
    if (!file.name.toLowerCase().endsWith(".pdf")) {
      elements.record.value = "";
      showMessage(actions, "Please choose a PDF file.");
      return;
    }
    showRecord(file.name, "Selected · PDF");
    showMessage(actions, "Vaccination record replaced. (Demo: the file is not uploaded.)");
    setStatus("Not submitted");
  });

  // "Save draft" skips the browser's checks, so an unfinished form can be saved.
  document.querySelector('button[value="draft"]').formNoValidate = true;

  form.addEventListener("submit", function (event) {
    event.preventDefault();

    if (event.submitter && event.submitter.value === "draft") {
      if (saveData("pawhavenBoardingDraft", getFormData())) {
        setStatus("Draft saved");
        showMessage(actions, "Draft saved in this browser.");
      } else {
        showMessage(actions, "Your browser blocked saving, so the draft was not kept.");
      }
      return;
    }

    saveData("pawhavenBoardingDraft", getFormData());
    saveData("pawhavenBoardingRequest", getFormData());
    setStatus("Submitted");
    showMessage(actions, "Request submitted! Opening your boarding requests… (Demo only.)");

    setTimeout(function () {
      window.location.href = "boarding-stay.html";
    }, 1500);
  });

  // Put back the saved draft.
  const saved = loadData("pawhavenBoardingDraft");
  if (saved) {
    fieldNames.forEach(function (name) {
      elements[name].value = saved[name];
    });
    if (saved.record !== recordName) {
      showRecord(saved.record, "Selected · PDF");
    }
    updateSummary();
    setStatus("Draft saved");
  }

  checkForm();
}


/* ---------- Boarding stay (boarding-stay.html) ---------- */

function setupStayPage() {
  const details = document.querySelector(".bd-details");
  if (!details) {
    return;
  }

  // Show the details from the last submitted request.
  const request = loadData("pawhavenBoardingRequest");
  if (request) {
    const start = parseDate(request.dropoff);
    const end = parseDate(request.pickup);
    const nights = nightsText(countNights(start, end));
    const dates = details.querySelectorAll(".bd-dates dd");

    let range = start.getUTCDate() + " " + MONTHS[start.getUTCMonth()];
    if (start.getUTCMonth() === end.getUTCMonth() && start.getUTCFullYear() === end.getUTCFullYear()) {
      range = String(start.getUTCDate());
    } else if (start.getUTCFullYear() !== end.getUTCFullYear()) {
      range = range + " " + start.getUTCFullYear();
    }
    let separator = " – ";
    if (range === String(start.getUTCDate())) {
      separator = "–";
    }
    range = range + separator + end.getUTCDate() + " " + MONTHS[end.getUTCMonth()] + " " + end.getUTCFullYear();

    document.querySelector(".bd-pet-dates").textContent = range + " · " + nights;
    dates[0].textContent = shortDate(start);
    dates[1].textContent = shortDate(end);
    details.querySelector(".bd-dates + .bd-muted").textContent = nights + " · " + request.reason;
    details.querySelector(".bd-record-file").textContent = request.record;
    details.querySelector(".bd-emergency").textContent = request.emergency_name + " · " + request.emergency_phone;
    details.querySelector(".bd-away").textContent = "Your contact while away: " + request.contact;

    // Only replace the care text if it was edited, to keep your line breaks.
    if (request.careChanged) {
      details.querySelector(".bd-care").textContent = request.instructions;
    }
  }

  details.querySelector(".bd-record-file").addEventListener("click", function (event) {
    event.preventDefault();
    alert("Demo: the PDF file is not stored, so it cannot be opened.");
  });

  details.querySelector(".bd-contact").addEventListener("click", function (event) {
    event.preventDefault();
    alert("Contact Happy Tails Shelter\n\nThis demo cannot send messages. For urgent care, contact the shelter directly.");
  });
}


/* ---------- Start everything ---------- */

setupSidebar();
setupBrowsePage();
setupQuizPage();
setupRecommendedPage();
setupMatchingPage();
setupApplicationPage();
setupBoardingPage();
setupStayPage();
