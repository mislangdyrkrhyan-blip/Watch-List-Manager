/* =========================================================
   MEDIA CODEX
   LocalStorage edition

   Business rules:

   - Only ONE item can be currently_watching.
   - Editing never changes category.
   - Category changes happen only through dedicated actions.
   - Titles are compared case-insensitively.
   - Leading/trailing whitespace is ignored for duplicates.
   - Random only selects from Watchlist.
   - Ongoing Series can contain multiple titles.
   - Ongoing has Finish / Cancel / Drop / Edit.
   - Bulk Add supports:
       Watchlist
       Ongoing
       Finished

   Currently Watching is intentionally excluded
   from Bulk Add.
========================================================= */


/* =========================================================
   STORAGE
========================================================= */

const STORAGE_KEY =
    "media-codex-series";


function loadSeries() {

    try {

        const saved =
            localStorage.getItem(
                STORAGE_KEY
            );


        return saved
            ? JSON.parse(saved)
            : [];

    } catch (error) {

        console.error(
            "Could not load saved series:",
            error
        );


        return [];
    }
}


function saveSeries() {

    try {

        localStorage.setItem(
            STORAGE_KEY,
            JSON.stringify(series)
        );

    } catch (error) {

        console.error(
            "Could not save series:",
            error
        );


        showToast(
            "Your changes could not be saved."
        );
    }
}


let series =
    loadSeries();


/* =========================================================
   DOM ELEMENTS
========================================================= */


/* Lists */

const currentlyWatchingList =
    document.getElementById(
        "currentlyWatchingList"
    );


const ongoingList =
    document.getElementById(
        "ongoingList"
    );


const watchlistList =
    document.getElementById(
        "watchlistList"
    );


const finishedList =
    document.getElementById(
        "finishedList"
    );


/* Main controls */

const searchInput =
    document.getElementById(
        "searchInput"
    );


const addSeriesButton =
    document.getElementById(
        "addSeriesButton"
    );


const bulkAddButton =
    document.getElementById(
        "bulkAddButton"
    );


const randomButton =
    document.getElementById(
        "randomButton"
    );


/* =========================================================
   ADD / EDIT DIALOG
========================================================= */

const seriesDialog =
    document.getElementById(
        "seriesDialog"
    );


const seriesForm =
    document.getElementById(
        "seriesForm"
    );


const dialogTitle =
    document.getElementById(
        "dialogTitle"
    );


const titleInput =
    document.getElementById(
        "titleInput"
    );


const descriptionInput =
    document.getElementById(
        "descriptionInput"
    );


const editId =
    document.getElementById(
        "editId"
    );


const categoryNote =
    document.getElementById(
        "categoryNote"
    );


const closeDialogButton =
    document.getElementById(
        "closeDialogButton"
    );


const cancelDialogButton =
    document.getElementById(
        "cancelDialogButton"
    );


/* =========================================================
   BULK ADD DIALOG
========================================================= */

const bulkDialog =
    document.getElementById(
        "bulkDialog"
    );


const bulkAddInput =
    document.getElementById(
        "bulkInput"
    );


const bulkCount =
    document.getElementById(
        "bulkCount"
    );


const closeBulkDialogButton =
    document.getElementById(
        "closeBulkDialogButton"
    );


const cancelBulkButton =
    document.getElementById(
        "cancelBulkButton"
    );


const importBulkButton =
    document.getElementById(
        "importBulkButton"
    );


/* =========================================================
   DELETE DIALOG
========================================================= */

const deleteDialog =
    document.getElementById(
        "deleteDialog"
    );


const deleteTitle =
    document.getElementById(
        "deleteTitle"
    );


const cancelDeleteButton =
    document.getElementById(
        "cancelDeleteButton"
    );


const confirmDeleteButton =
    document.getElementById(
        "confirmDeleteButton"
    );


/* =========================================================
   RANDOM PANEL
========================================================= */

const randomPanel =
    document.getElementById(
        "randomPanel"
    );


const randomTitle =
    document.getElementById(
        "randomTitle"
    );


const randomDescription =
    document.getElementById(
        "randomDescription"
    );


const randomWatchButton =
    document.getElementById(
        "randomWatchButton"
    );


const randomOngoingButton =
    document.getElementById(
        "randomOngoingButton"
    );


const pickAgainButton =
    document.getElementById(
        "pickAgainButton"
    );


/* =========================================================
   TOAST
========================================================= */

const toast =
    document.getElementById(
        "toast"
    );


/* =========================================================
   APPLICATION STATE
========================================================= */

let selectedForDeletion =
    null;


let randomSelectionId =
    null;


let toastTimer =
    null;


/* =========================================================
   HELPERS
========================================================= */


/*
    Duplicate normalization.

    These are considered identical:

        One Piece
        one piece
         ONE PIECE

    This same normalization should eventually be
    used by the database when we add one.
*/

function normalizeTitle(title) {

    return title
        .trim()
        .toLowerCase();
}


/*
    Generate a simple local ID.
*/

function createId() {

    return (
        Date.now().toString(36) +
        Math.random()
            .toString(36)
            .substring(2)
    );
}


/*
    Human-readable category names.
*/

function formatStatus(status) {

    const labels = {

        watchlist:
            "WATCHLIST",

        currently_watching:
            "CURRENTLY WATCHING",

        ongoing:
            "ONGOING",

        finished:
            "FINISHED"
    };


    return (
        labels[status] ||
        status.toUpperCase()
    );
}


/*
    Prevent user-entered text from being interpreted
    as HTML.
*/

function escapeHtml(value) {

    return String(value)
        .replace(
            /&/g,
            "&amp;"
        )
        .replace(
            /</g,
            "&lt;"
        )
        .replace(
            />/g,
            "&gt;"
        )
        .replace(
            /"/g,
            "&quot;"
        )
        .replace(
            /'/g,
            "&#039;"
        );
}


/*
    Toast notification.
*/

function showToast(message) {

    clearTimeout(
        toastTimer
    );


    toast.textContent =
        message;


    toast.classList.add(
        "show"
    );


    toastTimer =
        setTimeout(
            () => {

                toast.classList.remove(
                    "show"
                );

            },
            3500
        );
}


/* =========================================================
   SORTING
========================================================= */


/*
    Always alphabetize titles.

    No date-added sorting is used.
*/

function sortAlphabetically(items) {

    return [...items].sort(
        (a, b) =>

            a.title.localeCompare(
                b.title,
                undefined,
                {
                    sensitivity:
                        "base"
                }
            )
    );
}


/* =========================================================
   SEARCH
========================================================= */

function getSearchResults(items) {

    const query =
        searchInput.value
            .trim()
            .toLowerCase();


    if (!query) {

        return items;
    }


    return items.filter(
        item => {

            const titleMatches =
                item.title
                    .toLowerCase()
                    .includes(
                        query
                    );


            const descriptionMatches =
                item.description &&
                item.description
                    .toLowerCase()
                    .includes(
                        query
                    );


            return (
                titleMatches ||
                descriptionMatches
            );
        }
    );
}


/* =========================================================
   RENDER
========================================================= */

function render() {

    const filtered =
        getSearchResults(
            series
        );


    renderCategory(
        filtered,
        "currently_watching",
        currentlyWatchingList,
        "Nothing currently watching. Choose something from your Watchlist.",
        "current-card"
    );


    renderCategory(
        filtered,
        "ongoing",
        ongoingList,
        "You're not following any ongoing series.",
        "ongoing-card"
    );


    renderCategory(
        filtered,
        "watchlist",
        watchlistList,
        "Your Watchlist is empty.",
        "watchlist-card"
    );


    renderCategory(
        filtered,
        "finished",
        finishedList,
        "You haven't finished any series yet.",
        "finished-card"
    );
}


function renderCategory(
    allItems,
    status,
    container,
    emptyMessage,
    cardClass
) {

    const items =
        sortAlphabetically(

            allItems.filter(
                item =>
                    item.status ===
                    status
            )
        );


    if (items.length === 0) {

        container.innerHTML = `

            <div class="empty-state">

                <span class="empty-state-symbol">
                    ✦
                </span>

                <p>
                    ${escapeHtml(
                        emptyMessage
                    )}
                </p>

            </div>
        `;

        return;
    }


    container.innerHTML =
        items
            .map(
                (item, index) =>
                    createCard(
                        item,
                        index + 1,
                        cardClass
                    )
            )
            .join("");
}


/* =========================================================
   CARD CREATION
========================================================= */

function createCard(
    item,
    index,
    cardClass
) {

    const description =
        item.description?.trim()

            ? escapeHtml(
                item.description
            )

            : "No notes have been added to this entry.";


    let actions = "";


    /* =====================================================
       CURRENTLY WATCHING
    ====================================================== */

    if (
        item.status ===
        "currently_watching"
    ) {

        actions = `

            <button
                class="button"
                data-action="finish"
                data-id="${item.id}"
            >
                Finish
            </button>


            <button
                class="button"
                data-action="cancel"
                data-id="${item.id}"
            >
                Cancel
            </button>


            <button
                class="button"
                data-action="delete"
                data-id="${item.id}"
            >
                Drop
            </button>


            <button
                class="button"
                data-action="edit"
                data-id="${item.id}"
            >
                Edit
            </button>

        `;
    }


    /* =====================================================
       WATCHLIST
    ====================================================== */

    if (
        item.status ===
        "watchlist"
    ) {

        actions = `

            <button
                class="button button-primary"
                data-action="watch-now"
                data-id="${item.id}"
            >
                Watch Now
            </button>


            <button
                class="button"
                data-action="add-ongoing"
                data-id="${item.id}"
            >
                Add to Ongoing
            </button>


            <button
                class="button"
                data-action="edit"
                data-id="${item.id}"
            >
                Edit
            </button>


            <button
                class="button"
                data-action="delete"
                data-id="${item.id}"
            >
                Delete
            </button>

        `;
    }


    /* =====================================================
       ONGOING

       Ongoing has the same controls as
       Currently Watching.

       Finish → Finished
       Cancel → Watchlist
       Drop → Delete
       Edit → Edit information
    ====================================================== */

    if (
        item.status ===
        "ongoing"
    ) {

        actions = `

            <button
                class="button"
                data-action="ongoing-finish"
                data-id="${item.id}"
            >
                Finish
            </button>


            <button
                class="button"
                data-action="ongoing-cancel"
                data-id="${item.id}"
            >
                Cancel
            </button>


            <button
                class="button"
                data-action="delete"
                data-id="${item.id}"
            >
                Drop
            </button>


            <button
                class="button"
                data-action="edit"
                data-id="${item.id}"
            >
                Edit
            </button>

        `;
    }


    /* =====================================================
       FINISHED
    ====================================================== */

    if (
        item.status ===
        "finished"
    ) {

        actions = `

            <button
                class="button button-secondary"
                data-action="re-add"
                data-id="${item.id}"
            >
                Re-add to Watchlist
            </button>


            <button
                class="button"
                data-action="edit"
                data-id="${item.id}"
            >
                Edit
            </button>


            <button
                class="button"
                data-action="delete"
                data-id="${item.id}"
            >
                Delete
            </button>

        `;
    }


    return `

        <article
            class="series-card ${cardClass}"
        >

            <div class="card-top">

                <span class="card-index">
                    ${String(index).padStart(
                        2,
                        "0"
                    )}
                </span>


                <span class="card-status">
                    ${formatStatus(
                        item.status
                    )}
                </span>

            </div>


            <h3 class="series-title">
                ${escapeHtml(
                    item.title
                )}
            </h3>


            <p class="series-description">
                ${description}
            </p>


            <div class="card-actions">
                ${actions}
            </div>

        </article>
    `;
}


/* =========================================================
   FIND SERIES
========================================================= */

function findSeries(id) {

    return series.find(
        item =>
            item.id === id
    );
}


/* =========================================================
   ADD SERIES
========================================================= */

function openAddDialog() {

    editId.value =
        "";


    titleInput.value =
        "";


    descriptionInput.value =
        "";


    dialogTitle.textContent =
        "Add a Series";


    categoryNote.textContent =
        "New entries are added to your Watchlist.";


    seriesDialog.showModal();


    setTimeout(
        () => titleInput.focus(),
        50
    );
}


function addSeries(
    title,
    description
) {

    const cleanTitle =
        title.trim();


    if (!cleanTitle) {

        showToast(
            "Please enter a title."
        );


        return false;
    }


    /*
        Duplicate prevention.

        The comparison ignores capitalization
        and surrounding whitespace.
    */

    const normalized =
        normalizeTitle(
            cleanTitle
        );


    const duplicate =
        series.some(
            item =>
                normalizeTitle(
                    item.title
                ) === normalized
        );


    if (duplicate) {

        showToast(
            `"${cleanTitle}" is already in your library.`
        );


        return false;
    }


    const now =
        new Date().toISOString();


    const newSeries = {

        id:
            createId(),

        title:
            cleanTitle,

        description:
            description.trim(),

        status:
            "watchlist",

        createdAt:
            now,

        updatedAt:
            now
    };


    series.push(
        newSeries
    );


    saveSeries();

    render();


    showToast(
        `"${cleanTitle}" was added to your Watchlist.`
    );


    return true;
}


/* =========================================================
   EDIT
========================================================= */

function openEditDialog(id) {

    const item =
        findSeries(id);


    if (!item) {
        return;
    }


    editId.value =
        item.id;


    titleInput.value =
        item.title;


    descriptionInput.value =
        item.description || "";


    dialogTitle.textContent =
        "Edit Entry";


    /*
        There is deliberately no category selector.

        Editing cannot change status.
    */

    categoryNote.textContent =
        `Category: ${formatStatus(
            item.status
        )}. Category cannot be changed while editing.`;


    seriesDialog.showModal();


    setTimeout(
        () => titleInput.focus(),
        50
    );
}


function updateSeries(
    id,
    title,
    description
) {

    const item =
        findSeries(id);


    if (!item) {
        return false;
    }


    const cleanTitle =
        title.trim();


    if (!cleanTitle) {

        showToast(
            "A series needs a title."
        );


        return false;
    }


    const normalized =
        normalizeTitle(
            cleanTitle
        );


    const duplicate =
        series.some(
            other =>
                other.id !== id &&
                normalizeTitle(
                    other.title
                ) === normalized
        );


    if (duplicate) {

        showToast(
            `"${cleanTitle}" is already in your library.`
        );


        return false;
    }


    item.title =
        cleanTitle;


    item.description =
        description.trim();


    item.updatedAt =
        new Date().toISOString();


    /*
        Status remains untouched.
    */

    saveSeries();

    render();


    showToast(
        `"${cleanTitle}" was updated.`
    );


    return true;
}


/* =========================================================
   CATEGORY TRANSITIONS
========================================================= */


/*
    WATCHLIST → CURRENTLY WATCHING

    Maximum = ONE.

    Existing Currently Watching is NEVER replaced.
*/

function watchNow(id) {

    const item =
        findSeries(id);


    if (!item) {
        return;
    }


    const current =
        series.find(
            entry =>
                entry.status ===
                "currently_watching"
        );


    if (current) {

        showToast(
            `Currently Watching is already occupied by "${current.title}". Finish or cancel it before starting another series.`
        );


        return;
    }


    item.status =
        "currently_watching";


    item.updatedAt =
        new Date().toISOString();


    saveSeries();

    render();


    showToast(
        `"${item.title}" is now Currently Watching.`
    );
}


/*
    WATCHLIST → ONGOING
*/

function addToOngoing(id) {

    const item =
        findSeries(id);


    if (!item) {
        return;
    }


    item.status =
        "ongoing";


    item.updatedAt =
        new Date().toISOString();


    saveSeries();

    render();


    showToast(
        `"${item.title}" is now in Ongoing Series.`
    );
}


/*
    CURRENTLY WATCHING → FINISHED
*/

function finishSeries(id) {

    const item =
        findSeries(id);


    if (!item) {
        return;
    }


    item.status =
        "finished";


    item.updatedAt =
        new Date().toISOString();


    saveSeries();

    render();


    showToast(
        `"${item.title}" has been marked finished.`
    );
}


/*
    CURRENTLY WATCHING → WATCHLIST

    Cancel is NOT deletion.
*/

function cancelWatching(id) {

    const item =
        findSeries(id);


    if (!item) {
        return;
    }


    item.status =
        "watchlist";


    item.updatedAt =
        new Date().toISOString();


    saveSeries();

    render();


    showToast(
        `"${item.title}" returned to your Watchlist.`
    );
}


/*
    ONGOING → FINISHED
*/

function finishOngoingSeries(id) {

    const item =
        findSeries(id);


    if (!item) {
        return;
    }


    item.status =
        "finished";


    item.updatedAt =
        new Date().toISOString();


    saveSeries();

    render();


    showToast(
        `"${item.title}" has been marked finished.`
    );
}


/*
    ONGOING → WATCHLIST

    Cancel is NOT deletion.
*/

function cancelOngoingSeries(id) {

    const item =
        findSeries(id);


    if (!item) {
        return;
    }


    item.status =
        "watchlist";


    item.updatedAt =
        new Date().toISOString();


    saveSeries();

    render();


    showToast(
        `"${item.title}" returned to your Watchlist.`
    );
}


/*
    FINISHED → WATCHLIST

    Never directly to Currently Watching.
*/

function reAddToWatchlist(id) {

    const item =
        findSeries(id);


    if (!item) {
        return;
    }


    item.status =
        "watchlist";


    item.updatedAt =
        new Date().toISOString();


    saveSeries();

    render();


    showToast(
        `"${item.title}" was re-added to your Watchlist.`
    );
}


/* =========================================================
   DELETE
========================================================= */


/*
    All permanent deletion requires confirmation.
*/

function requestDelete(id) {

    const item =
        findSeries(id);


    if (!item) {
        return;
    }


    selectedForDeletion =
        id;


    deleteTitle.textContent =
        `"${item.title}"`;


    deleteDialog.showModal();
}


function confirmDelete() {

    if (!selectedForDeletion) {
        return;
    }


    const item =
        findSeries(
            selectedForDeletion
        );


    if (!item) {

        closeDeleteDialog();

        return;
    }


    const title =
        item.title;


    series =
        series.filter(
            entry =>
                entry.id !==
                selectedForDeletion
        );


    saveSeries();

    render();

    closeDeleteDialog();


    showToast(
        `"${title}" was permanently deleted.`
    );
}


function closeDeleteDialog() {

    selectedForDeletion =
        null;


    if (deleteDialog.open) {

        deleteDialog.close();
    }
}


/* =========================================================
   RANDOM
========================================================= */


/*
    Random only chooses from Watchlist.

    Selecting a random title does NOT change
    its category.
*/

function showRandomSuggestion() {

    const watchlist =
        series.filter(
            item =>
                item.status ===
                "watchlist"
        );


    if (watchlist.length === 0) {

        randomPanel.classList.remove(
            "hidden"
        );


        randomSelectionId =
            null;


        randomTitle.textContent =
            "Nothing to suggest.";


        randomDescription.textContent =
            "Your Watchlist is empty, so there is nothing to suggest.";


        randomWatchButton.disabled =
            true;


        randomOngoingButton.disabled =
            true;


        return;
    }


    randomWatchButton.disabled =
        false;


    randomOngoingButton.disabled =
        false;


    const randomIndex =
        Math.floor(
            Math.random() *
            watchlist.length
        );


    const selected =
        watchlist[
            randomIndex
        ];


    randomSelectionId =
        selected.id;


    randomTitle.textContent =
        selected.title;


    randomDescription.textContent =
        selected.description ||
        "No notes have been added to this entry.";


    randomPanel.classList.remove(
        "hidden"
    );
}


/* =========================================================
   BULK ADD
========================================================= */


/*
    Opens the Bulk Add dialog.

    Bulk Add intentionally has no Currently Watching
    option.
*/

function openBulkDialog() {

    bulkAddInput.value =
        "";


    updateBulkCount();


    bulkDialog.showModal();


    setTimeout(
        () =>
            bulkAddInput.focus(),
        50
    );
}


/*
    Counts non-empty lines.

    Every line represents ONE title.
*/

function getBulkTitles() {

    return bulkAddInput.value
        .split(/\r?\n/)
        .map(
            title =>
                title.trim()
        )
        .filter(
            title =>
                title.length > 0
        );
}


/*
    Updates the "Titles detected" number.
*/

function updateBulkCount() {

    const titles =
        getBulkTitles();


    bulkCount.textContent =
        titles.length;
}


/*
    Gets the selected bulk-import category.
*/

function getSelectedBulkStatus() {

    const selected =
        document.querySelector(
            'input[name="bulkStatus"]:checked'
        );


    return selected
        ? selected.value
        : "watchlist";
}


/*
    Import multiple titles at once.

    Rules:
    - Blank lines are ignored.
    - Leading/trailing whitespace is removed.
    - Duplicate titles are skipped.
    - Currently Watching is impossible here.
*/

function importBulkTitles() {

    const titles =
        getBulkTitles();


    if (titles.length === 0) {

        showToast(
            "Please paste at least one title."
        );


        return;
    }


    const status =
        getSelectedBulkStatus();


    const now =
        new Date().toISOString();


    let addedCount =
        0;


    let duplicateCount =
        0;


    /*
        We maintain a Set of normalized titles
        already in the library.

        This makes duplicate checking simple and
        efficient for large imports.
    */

    const existingTitles =
        new Set(
            series.map(
                item =>
                    normalizeTitle(
                        item.title
                    )
            )
        );


    for (
        const rawTitle of titles
    ) {

        const cleanTitle =
            rawTitle.trim();


        if (!cleanTitle) {
            continue;
        }


        const normalized =
            normalizeTitle(
                cleanTitle
            );


        /*
            Duplicate found.

            Do not add another entry.
        */

        if (
            existingTitles.has(
                normalized
            )
        ) {

            duplicateCount++;

            continue;
        }


        /*
            Create the new entry.
        */

        series.push({

            id:
                createId(),

            title:
                cleanTitle,

            description:
                "",

            status:
                status,

            createdAt:
                now,

            updatedAt:
                now
        });


        /*
            Add immediately to the Set so
            duplicates within the SAME paste
            are also prevented.

            Example:

            Frieren
            frieren
            FRIEREN

            → only one is added.
        */

        existingTitles.add(
            normalized
        );


        addedCount++;
    }


    saveSeries();

    render();


    bulkDialog.close();


    const categoryName =
        formatStatus(
            status
        );


    if (
        addedCount === 0 &&
        duplicateCount > 0
    ) {

        showToast(
            `Nothing new was added. ${duplicateCount} duplicate title${duplicateCount === 1 ? "" : "s"} skipped.`
        );


        return;
    }


    if (
        duplicateCount > 0
    ) {

        showToast(
            `${addedCount} title${addedCount === 1 ? "" : "s"} added to ${categoryName}. ${duplicateCount} duplicate${duplicateCount === 1 ? "" : "s"} skipped.`
        );


        return;
    }


    showToast(
        `${addedCount} title${addedCount === 1 ? "" : "s"} added to ${categoryName}.`
    );
}


/* =========================================================
   EVENT DELEGATION
========================================================= */


/*
    Cards are dynamically generated.

    Event delegation allows their buttons to work
    without attaching individual listeners every render.
*/

document.addEventListener(
    "click",
    event => {

        const button =
            event.target.closest(
                "[data-action]"
            );


        if (!button) {
            return;
        }


        const action =
            button.dataset.action;


        const id =
            button.dataset.id;


        switch (action) {


            /* Watchlist */

            case "watch-now":

                watchNow(id);

                break;


            case "add-ongoing":

                addToOngoing(id);

                break;


            /* Currently Watching */

            case "finish":

                finishSeries(id);

                break;


            case "cancel":

                cancelWatching(id);

                break;


            /* Ongoing */

            case "ongoing-finish":

                finishOngoingSeries(id);

                break;


            case "ongoing-cancel":

                cancelOngoingSeries(id);

                break;


            /* Finished */

            case "re-add":

                reAddToWatchlist(id);

                break;


            /* Shared */

            case "edit":

                openEditDialog(id);

                break;


            case "delete":

                requestDelete(id);

                break;
        }
    }
);


/* =========================================================
   ADD
========================================================= */

addSeriesButton.addEventListener(
    "click",
    openAddDialog
);


/* =========================================================
   BULK ADD
========================================================= */

bulkAddButton.addEventListener(
    "click",
    openBulkDialog
);


closeBulkDialogButton.addEventListener(
    "click",
    () => {

        bulkDialog.close();
    }
);


cancelBulkButton.addEventListener(
    "click",
    () => {

        bulkDialog.close();
    }
);


bulkAddInput.addEventListener(
    "input",
    updateBulkCount
);


importBulkButton.addEventListener(
    "click",
    importBulkTitles
);


/* =========================================================
   SEARCH
========================================================= */

searchInput.addEventListener(
    "input",
    render
);


/* =========================================================
   RANDOM
========================================================= */

randomButton.addEventListener(
    "click",
    showRandomSuggestion
);


pickAgainButton.addEventListener(
    "click",
    showRandomSuggestion
);


/* =========================================================
   RANDOM → WATCH NOW
========================================================= */

randomWatchButton.addEventListener(
    "click",
    () => {

        if (!randomSelectionId) {
            return;
        }


        /*
            watchNow() handles the
            Currently Watching maximum.

            Therefore this can never replace
            the existing Currently Watching title.
        */

        watchNow(
            randomSelectionId
        );
    }
);


/* =========================================================
   RANDOM → ONGOING
========================================================= */

randomOngoingButton.addEventListener(
    "click",
    () => {

        if (!randomSelectionId) {
            return;
        }


        addToOngoing(
            randomSelectionId
        );


        randomPanel.classList.add(
            "hidden"
        );
    }
);


/* =========================================================
   ADD / EDIT DIALOG
========================================================= */

closeDialogButton.addEventListener(
    "click",
    () => {

        seriesDialog.close();
    }
);


cancelDialogButton.addEventListener(
    "click",
    () => {

        seriesDialog.close();
    }
);


/* =========================================================
   ADD / EDIT FORM
========================================================= */

seriesForm.addEventListener(
    "submit",
    event => {

        event.preventDefault();


        const title =
            titleInput.value;


        const description =
            descriptionInput.value;


        /*
            Existing ID = edit.
        */

        if (editId.value) {

            const success =
                updateSeries(
                    editId.value,
                    title,
                    description
                );


            if (success) {

                seriesDialog.close();
            }


            return;
        }


        /*
            No ID = new entry.
        */

        const success =
            addSeries(
                title,
                description
            );


        if (success) {

            seriesDialog.close();
        }
    }
);


/* =========================================================
   DELETE CONFIRMATION
========================================================= */

cancelDeleteButton.addEventListener(
    "click",
    closeDeleteDialog
);


confirmDeleteButton.addEventListener(
    "click",
    confirmDelete
);


/* =========================================================
   INITIAL RENDER
========================================================= */

render();