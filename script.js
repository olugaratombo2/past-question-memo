const API_URL =
  "https://vesper-0a42dc72.base44.app/functions/listExamPapers";

const DATABASE_NAME = "ncvPastPapers";
const STORE_NAME = "papers";

const ADMIN_PASSWORD = "85085";
const ADMIN_SESSION_KEY = "ncvAdminAuthenticated";

const papersContainer = document.getElementById("papers");
const searchInput = document.getElementById("search");
const paperCount = document.getElementById("paperCount");
const paperForm = document.getElementById("paperForm");
const formMessage = document.getElementById("formMessage");
const adminLoginForm = document.getElementById("adminLoginForm");
const adminPassword = document.getElementById("adminPassword");
const loginMessage = document.getElementById("loginMessage");
const uploadPanel = document.getElementById("uploadPanel");
const questionPaperInput = document.getElementById("questionPaper");
const memorandumInput = document.getElementById("memorandum");
const submitPaperButton = document.getElementById("submitPaperButton");
const cancelEditButton = document.getElementById("cancelEditButton");

let papers = [];
let localPapers = [];
let editingPaperId = null;

function isAdminAuthenticated() {
  return sessionStorage.getItem(ADMIN_SESSION_KEY) === "true";
}

function showAdminPanel() {
  uploadPanel.hidden = false;
  adminLoginForm.closest(".admin-panel").hidden = true;
  renderPapers();
}

adminLoginForm.addEventListener("submit", (event) => {
  event.preventDefault();

  if (adminPassword.value === ADMIN_PASSWORD) {
    sessionStorage.setItem(ADMIN_SESSION_KEY, "true");
    loginMessage.textContent = "";
    showAdminPanel();
  } else {
    loginMessage.textContent = "Incorrect admin password.";
    adminPassword.value = "";
  }
});

if (isAdminAuthenticated()) {
  showAdminPanel();
}

function getPaperValue(paper, keys, fallback = "") {
  for (const key of keys) {
    if (paper[key] !== undefined && paper[key] !== null) {
      return paper[key];
    }
  }

  return fallback;
}

function openDatabase() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DATABASE_NAME, 1);

    request.onupgradeneeded = () => {
      const database = request.result;

      if (!database.objectStoreNames.contains(STORE_NAME)) {
        database.createObjectStore(STORE_NAME, {
          keyPath: "id",
          autoIncrement: true
        });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function saveLocalPaper(paper) {
  const database = await openDatabase();

  return new Promise((resolve, reject) => {
    const transaction = database.transaction(STORE_NAME, "readwrite");
    const request = transaction.objectStore(STORE_NAME).add(paper);

    request.onsuccess = () => {
      paper.id = request.result;
      resolve(paper);
    };

    request.onerror = () => reject(request.error);
  });
}

async function getLocalPapers() {
  const database = await openDatabase();

  return new Promise((resolve, reject) => {
    const transaction = database.transaction(STORE_NAME, "readonly");
    const request = transaction.objectStore(STORE_NAME).getAll();

    request.onsuccess = () => resolve(request.result.reverse());
    request.onerror = () => reject(request.error);
  });
}

async function updateLocalPaper(paper) {
  const database = await openDatabase();

  return new Promise((resolve, reject) => {
    const transaction = database.transaction(STORE_NAME, "readwrite");
    transaction.objectStore(STORE_NAME).put(paper);
    transaction.oncomplete = () => resolve(paper);
    transaction.onerror = () => reject(transaction.error);
  });
}

async function deleteLocalPaper(id) {
  const database = await openDatabase();

  return new Promise((resolve, reject) => {
    const transaction = database.transaction(STORE_NAME, "readwrite");
    transaction.objectStore(STORE_NAME).delete(id);
    transaction.oncomplete = resolve;
    transaction.onerror = () => reject(transaction.error);
  });
}

function prepareLocalPaper(paper) {
  return {
    ...paper,
    questionPaper: URL.createObjectURL(paper.questionFile),
    memorandum: URL.createObjectURL(paper.memorandumFile)
  };
}

function createViewButton(text, link, secondary = false) {
  if (!link || link === "#") {
    return null;
  }

  const button = document.createElement("a");
  button.className = `download-button${secondary ? " secondary" : ""}`;
  button.textContent = text;
  button.href = link;
  button.target = "_blank";
  button.rel = "noopener noreferrer";
  return button;
}

function createDownloadButton(text, link, secondary = false) {
  if (!link || link === "#") {
    return null;
  }

  const button = document.createElement("a");
  button.className = `download-button download-action${
    secondary ? " secondary" : ""
  }`;
  button.textContent = text;
  button.href = link;
  button.download = "";
  button.rel = "noopener noreferrer";
  return button;
}

function renderPapers(items = papers) {
  papersContainer.innerHTML = "";

  const sortedItems = [...items].sort((a, b) => {
    const yearA = Number(getPaperValue(a, ["year"], 0));
    const yearB = Number(getPaperValue(b, ["year"], 0));
    return yearB - yearA;
  });

  if (!sortedItems.length) {
    papersContainer.innerHTML = '<p class="status">No papers found.</p>';
    paperCount.textContent = "0 papers available";
    return;
  }

  paperCount.textContent =
    `${sortedItems.length} paper${sortedItems.length === 1 ? "" : "s"} available`;

  sortedItems.forEach((paper) => {
    const title = getPaperValue(
      paper,
      ["title", "name"],
      "Untitled Paper"
    );

    const subject = getPaperValue(
      paper,
      ["subject", "code", "paperCode"],
      "NCV"
    );

    const session = getPaperValue(
      paper,
      ["session", "examSession", "month", "examMonth"],
      ""
    );

    const year = getPaperValue(paper, ["year"], "");

    const questionLink = getPaperValue(
      paper,
      [
        "questionPaper",
        "questionPaperUrl",
        "questionLink",
        "downloadLink",
        "downloadUrl",
        "url"
      ],
      "#"
    );

    const memorandumLink = getPaperValue(
      paper,
      ["memorandum", "memorandumUrl", "memoLink", "memoUrl"],
      "#"
    );

    const card = document.createElement("article");
    card.className = "paper-card";

    const heading = document.createElement("h3");
    heading.textContent = title;

    const details = document.createElement("p");
    details.textContent = [subject, session, year]
      .filter(Boolean)
      .join(" • ");

    const viewQuestionButton = createViewButton(
      "View Question Paper",
      questionLink
    );

    const downloadQuestionButton = createDownloadButton(
      "Download Question Paper",
      questionLink
    );

    const viewMemoButton = createViewButton(
      "View Memorandum",
      memorandumLink,
      true
    );

    const downloadMemoButton = createDownloadButton(
      "Download Memorandum",
      memorandumLink,
      true
    );

    card.append(heading, details);

    [
      viewQuestionButton,
      downloadQuestionButton,
      viewMemoButton,
      downloadMemoButton
    ].forEach((button) => {
      if (button) {
        card.appendChild(button);
      }
    });

    if (isAdminAuthenticated() && paper.id !== undefined) {
      const editButton = document.createElement("button");
      editButton.type = "button";
      editButton.textContent = "Edit paper";
      editButton.addEventListener("click", () => beginPaperEdit(paper));

      const deleteButton = document.createElement("button");
      deleteButton.type = "button";
      deleteButton.textContent = "Delete paper";
      deleteButton.addEventListener("click", () => removePaper(paper.id));

      card.append(editButton, deleteButton);
    }

    if (
      !viewQuestionButton &&
      !downloadQuestionButton &&
      !viewMemoButton &&
      !downloadMemoButton
    ) {
      const unavailable = document.createElement("p");
      unavailable.textContent = "PDF files are not available.";
      card.appendChild(unavailable);
    }

    papersContainer.appendChild(card);
  });
}

async function loadPapers() {
  let apiPapers = [];

  try {
    const response = await fetch(API_URL);

    if (response.ok) {
      const data = await response.json();
      apiPapers = Array.isArray(data) ? data : data.papers || [];
    }
  } catch (error) {
    console.warn("Could not load online papers.", error);
  }

  try {
    const savedPapers = await getLocalPapers();
    localPapers = savedPapers.map(prepareLocalPaper);
  } catch (error) {
    console.warn("Could not load saved papers.", error);
  }

  papers = [...localPapers, ...apiPapers];

  if (!papers.length) {
    papersContainer.innerHTML =
      '<p class="status">No papers available yet.</p>';
    paperCount.textContent = "0 papers available";
  } else {
    renderPapers();
  }
}

function validatePdf(file) {
  return file && (
    file.type === "application/pdf" ||
    file.name.toLowerCase().endsWith(".pdf")
  );
}

function beginPaperEdit(paper) {
  editingPaperId = paper.id;
  document.getElementById("title").value = paper.title || "";
  document.getElementById("subject").value = paper.subject || "";
  document.getElementById("session").value = paper.session || "";
  document.getElementById("year").value = paper.year || "";
  questionPaperInput.value = "";
  memorandumInput.value = "";
  submitPaperButton.textContent = "Save Changes";
  cancelEditButton.hidden = false;
  formMessage.textContent = "Choose replacement PDFs only if you want to change them.";
  uploadPanel.scrollIntoView({ behavior: "smooth", block: "start" });
}

function resetPaperEditor() {
  editingPaperId = null;
  paperForm.reset();
  submitPaperButton.textContent = "Upload Paper";
  cancelEditButton.hidden = true;
  formMessage.textContent = "";
  formMessage.className = "form-message";
}

async function removePaper(id) {
  if (!window.confirm("Delete this uploaded paper and its files?")) {
    return;
  }

  try {
    await deleteLocalPaper(id);
    localPapers = localPapers.filter((paper) => paper.id !== id);
    papers = [...localPapers, ...papers.filter((paper) => paper.id === undefined)];
    renderPapers();
    if (editingPaperId === id) resetPaperEditor();
  } catch (error) {
    console.error(error);
    formMessage.className = "form-message error";
    formMessage.textContent = "The paper could not be deleted.";
  }
}

cancelEditButton.addEventListener("click", resetPaperEditor);

searchInput.addEventListener("input", (event) => {
  const query = event.target.value.toLowerCase().trim();

  const filteredPapers = papers.filter((paper) => {
    return Object.values(paper)
      .filter((value) => typeof value !== "object")
      .join(" ")
      .toLowerCase()
      .includes(query);
  });

  renderPapers(filteredPapers);
});

paperForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  if (!isAdminAuthenticated()) {
    formMessage.className = "form-message error";
    formMessage.textContent = "Only the administrator can upload papers.";
    uploadPanel.hidden = true;
    return;
  }

  formMessage.className = "form-message";
  formMessage.textContent = "Saving paper...";

  const questionFile = questionPaperInput.files[0];
  const memorandumFile = memorandumInput.files[0];
  const session = document.getElementById("session").value;
  const year = Number(document.getElementById("year").value);

  if (year < 2010 || year > 2026) {
    formMessage.className = "form-message error";
    formMessage.textContent = "The year must be between 2010 and 2026.";
    return;
  }

  if (!session) {
    formMessage.className = "form-message error";
    formMessage.textContent =
      "Please select February, March, June, or November.";
    return;
  }

  const existingPaper = editingPaperId === null
    ? null
    : localPapers.find((paper) => paper.id === editingPaperId);

  if (
    (questionFile && !validatePdf(questionFile)) ||
    (memorandumFile && !validatePdf(memorandumFile)) ||
    (!existingPaper && (!questionFile || !memorandumFile))
  ) {
    formMessage.className = "form-message error";
    formMessage.textContent =
      "Both files must be valid PDF documents. When editing, you can keep existing files.";
    return;
  }

  try {
    const paperData = {
      ...(existingPaper || {}),
      title: document.getElementById("title").value.trim(),
      subject: document.getElementById("subject").value.trim(),
      session,
      year,
      questionFile: questionFile || existingPaper?.questionFile,
      memorandumFile: memorandumFile || existingPaper?.memorandumFile
    };

    let savedPaper;
    if (existingPaper) {
      savedPaper = await updateLocalPaper(paperData);
      localPapers = localPapers.map((paper) =>
        paper.id === savedPaper.id ? prepareLocalPaper(savedPaper) : paper
      );
    } else {
      savedPaper = await saveLocalPaper(paperData);
      localPapers.unshift(prepareLocalPaper(savedPaper));
    }

    papers = [...localPapers, ...papers.filter((paper) => paper.id === undefined)];
    renderPapers();
    resetPaperEditor();
    formMessage.textContent = existingPaper
      ? "Paper changes saved successfully."
      : "Paper and memorandum saved successfully.";
  } catch (error) {
    console.error(error);
    formMessage.className = "form-message error";
    formMessage.textContent =
      "The files could not be saved in this browser.";
  }
});

loadPapers();