let expensesData = [];
let incomeData = [];
let editingExpenseId = null;
let editingIncomeId = null;
let incomeExpenseChart = null;
let expenseCategoryChart = null;
let editMode = "expense";
let expenseFilterState = { period: "monthly" };
let incomeFilterState = { period: "monthly" };
let currentSearchQuery = "";
let searchDebounceTimer = null;
let filtersInitialized = false;
const currencySymbol = "\u20b9";


/* =========================
   SESSION
========================= */

checkSession();

async function checkSession(){

    const {
        data: { user }
    } = await supabaseClient.auth.getUser();

    if(!user){

        window.location.replace("login.html");
    }
}





/* =========================
   ROUTING
========================= */

const routes = {

    dashboard: "dashboardSection",

    expenses: "expensesSection",

    income: "incomeSection",

    reports: "reportsSection"
};


function getActiveRoute(){

    return window.location.hash.replace("#","")
    || "dashboard";
}



function navigate(route){

    window.location.hash = route;
}



function loadRoute(){

    const hash =

    getActiveRoute();



    Object.values(routes).forEach(section => {

        document
        .getElementById(section)
        .style.display = "none";
    });



    const activeSection =

    routes[hash] ||

    routes.dashboard;



    document
    .getElementById(activeSection)
    .style.display = "block";



    closeSidebar();

    updateSearchVisibility();

    renderActiveTransactionView();
}



window.addEventListener(

    "hashchange",

    loadRoute
);





/* =========================
   SIDEBAR
========================= */

function toggleSidebar(){

    document
    .getElementById("sidebar")
    .classList.toggle("showSidebar");



    document
    .getElementById("overlay")
    .classList.toggle("showOverlay");
}



function closeSidebar(){

    document
    .getElementById("sidebar")
    .classList.remove("showSidebar");



    document
    .getElementById("overlay")
    .classList.remove("showOverlay");
}





/* =========================
   PROFILE MENU
========================= */

function toggleProfileMenu(){

    document
    .getElementById("profileMenu")
    .classList.toggle("showProfileMenu");
}



window.addEventListener("click", function(e){

    const profileMenu =

    document.getElementById("profileMenu");



    const avatar =

    document.getElementById("userAvatar");



    if(

        !profileMenu.contains(e.target)

        &&

        !avatar.contains(e.target)
    ){

        profileMenu.classList.remove(

            "showProfileMenu"
        );
    }
});





/* =========================
   USER INFO
========================= */

async function loadUserInfo(){

    const {

        data: { user }

    } = await supabaseClient.auth.getUser();



    const fullName =

    user.user_metadata.full_name ||

    user.email.split("@")[0];



    const firstLetter =

    fullName.charAt(0).toUpperCase();



    document
    .getElementById("profileName")
    .innerText = fullName;



    document
    .getElementById("profileEmail")
    .innerText = user.email;



    document
    .getElementById("userAvatar")
    .innerText = firstLetter;



    document
    .getElementById("profileAvatar")
    .innerText = firstLetter;
}





/* =========================
   TODAY DATE
========================= */

function setTodayDate(){

    const today =

    new Date()

    .toISOString()

    .split("T")[0];



    document
    .getElementById("expenseDate")
    .value = today;



    if(document.getElementById("incomeDate")){

        document
        .getElementById("incomeDate")
        .value = today;
    }
}





/* =========================
   CATEGORY SHEET
========================= */

function openCategorySheet(){

    document
        .getElementById("categorySheet")
        .classList.add("show");

    document
        .getElementById("categoryBackdrop")
        .classList.add("show");

}

function closeCategorySheet(){

    document
        .getElementById("categorySheet")
        .classList.remove("show");

    document
        .getElementById("categoryBackdrop")
        .classList.remove("show");

}

function selectCategory(value,text){

    document
        .getElementById("category")
        .value = value;

    document
        .getElementById("selectedCategory")
        .innerHTML = text;

    closeCategorySheet();

}

/* =========================
   TOAST
========================= */

function showToast(title,message,type="success"){

    const container =
    document.getElementById("toastContainer");

    const icons={

        success:"fa-check",

        error:"fa-xmark",

        info:"fa-circle-info"

    };

    const toast=
    document.createElement("div");

    toast.className=
    `toast ${type}`;

    toast.innerHTML=`

        <div class="toast-icon">

            <i class="fa-solid ${icons[type]}"></i>

        </div>

        <div class="toast-content">

            <h4>${title}</h4>

            <p>${message}</p>

        </div>

        <div class="toast-progress"></div>

    `;

    container.appendChild(toast);

    requestAnimationFrame(()=>{

        toast.classList.add("show");

    });

    setTimeout(()=>{

        toast.classList.remove("show");

        setTimeout(()=>{

            toast.remove();

        },350);

    },2500);

}

/* =========================
   COUNTER ANIMATION
========================= */

function animateValue(element,start,end,duration=900){

    if(!element) return;

    start = Number(start) || 0;
    end = Number(end) || 0;

    const range = end - start;

    const startTime = performance.now();

    function update(currentTime){

        const progress = Math.min(
            (currentTime - startTime) / duration,
            1
        );

        const ease =
        1 - Math.pow(1 - progress,3);

        const value =
        Math.round(start + range * ease);

        element.textContent =
        "₹" + value.toLocaleString("en-IN");

        if(progress < 1){

            requestAnimationFrame(update);

        }

    }

    requestAnimationFrame(update);

}

/* =========================
   CURRENCY FORMAT
========================= */

function formatCurrency(amount){

    return "₹" + Number(amount).toLocaleString("en-IN");

}

/* =========================
   ADD EXPENSE
========================= */

async function addExpense(){

    const amount =

    document
    .getElementById("amount")
    .value;



    const category =

    document
    .getElementById("category")
    .value;



    const description =

    document
    .getElementById("description")
    .value;



    const expenseDate =

    document
    .getElementById("expenseDate")
    .value;



    if(

        amount === ""

        ||

        category === ""
    ){

        showToast(

            "Missing Details",

            "Please enter amount and category.",

            "error"

        );

        return;
    }



    const {

        data: { user }

    } = await supabaseClient.auth.getUser();



    const { error } =

    await supabaseClient

    .from("expenses")

    .insert([

        {

            user_id: user.id,

            amount: amount,

            category: category,

            description: description,

            expense_date: expenseDate
        }
    ]);



    if(error){

        showToast(

            "Expense Failed",

            error.message,

            "error"

        );

    }
    else{

        document
        .getElementById("amount")
        .value = "";



        document
        .getElementById("description")
        .value = "";



        document
        .getElementById("category")
        .value = "";



        setTodayDate();

        document
        .getElementById("selectedCategory")
        .innerHTML = "🍔 Select Category";

        showToast(

            "Expense Added",

            "Saved successfully.",

            "success"

        );

        loadDashboard();
    }
}





/* =========================
   ADD INCOME
========================= */

async function addIncome(){

    const amount =

    document
    .getElementById("incomeAmount")
    .value;



    const source =

    document
    .getElementById("incomeSource")
    .value;

    const incomeDate =

    document
    .getElementById("incomeDate")
    .value;

    if(

        amount === ""

        ||

        source === ""
    ){

        showToast(

            "Missing Details",

            "Please enter amount and source.",

            "error"

        );

        return;
    }



    const {

        data: { user }

    } = await supabaseClient.auth.getUser();



    const { error } =

    await supabaseClient

    .from("income")

    .insert([

        {

            user_id: user.id,

            amount: amount,

            source: source,

            income_date: incomeDate
        }
    ]);



    if(error){

        showToast(

            "Income Failed",

            error.message,

            "error"

        );
    }
    else{

        document
        .getElementById("incomeAmount")
        .value = "";



        document
        .getElementById("incomeSource")
        .value = "";



        showToast(

            "Income Added",

            "Recorded successfully.",

            "success"

        );

        loadDashboard();
    }
}




/* =========================
   DELETE INCOME
========================= */

async function deleteIncome(id){

    const modal =

    document.getElementById(

        "deleteModal"
    );

    document.getElementById(

        "deleteTitle"
    ).innerText = "Delete Income?";



    document.getElementById(

        "deleteText"
    ).innerText =

    "This income will be permanently removed.";



    modal.classList.add(

        "showDeleteModal"
    );



    document
    .getElementById("confirmDeleteBtn")

    .onclick = async function(){

        const { error } =

        await supabaseClient

        .from("income")

        .delete()

        .eq("id", id);




        if(error){

            showToast(

                "Delete Failed",

                error.message,

                "error"

            );
        }
        else{

            modal.classList.remove(

                "showDeleteModal"
            );

            showToast(

                "Income Deleted",

                "Removed successfully.",

                "error"

            );

            loadDashboard();
        }
    };
}


function closeDeleteModal(){

    document
    .getElementById("deleteModal")

    .classList.remove(

        "showDeleteModal"
    );
}


/* =========================
   DELETE EXPENSE
========================= */

async function deleteExpense(id){

    const modal =

    document.getElementById(

        "deleteModal"
    );



    document.getElementById(

        "deleteTitle"
    ).innerText = "Delete Expense?";



    document.getElementById(

        "deleteText"
    ).innerText =

    "This expense will be permanently removed.";




    modal.classList.add(

        "showDeleteModal"
    );



    document
    .getElementById("confirmDeleteBtn")

    .onclick = async function(){

        const { error } =

        await supabaseClient

        .from("expenses")

        .delete()

        .eq("id", id);




        if(error){

            showToast(

                "Delete Failed",

                error.message,

                "error"

            );
        }
        else{

            modal.classList.remove(

                "showDeleteModal"
            );

            showToast(

                "Expense Deleted",

                "Removed successfully.",

                "error"

            );

            loadDashboard();
        }
    };
}

function editExpenseById(id){

    const expense =
    expensesData.find(item => String(item.id) === String(id));

    if(expense){

        editExpense(expense);
    }
}


function editIncomeById(id){

    const income =
    incomeData.find(item => String(item.id) === String(id));

    if(income){

        editIncome(income);
    }
}


function closeEditModal(){

    document
        .getElementById("editExpenseModal")
        .classList.remove("showDeleteModal");

    editingExpenseId = null;

    editingIncomeId = null;

    editMode = null;
}


async function editExpense(expense){

    editMode = "expense";

    editingExpenseId = expense.id;

    document
    .getElementById("editModalTitle")
    .innerText = "Edit Expense";

    document
    .getElementById("editModalText")
    .innerText = "Update this expense record.";

    document
    .getElementById("editDescriptionLabel")
    .innerText = "Description";

    document.getElementById("editAmount").value =
    expense.amount;

    document.getElementById("editDescription").value =
    expense.description || "";

    document.getElementById("editDate").value =
    expense.expense_date;

    document
    .getElementById("editExpenseModal")
    .classList.add("showDeleteModal");

}

async function updateExpense(){

    const amount =
    document.getElementById("editAmount").value;

    const description =
    document.getElementById("editDescription").value;

    const expense_date =
    document.getElementById("editDate").value;



    const { error } =

    await supabaseClient

    .from("expenses")

    .update({

        amount,
        description,
        expense_date

    })

    .eq("id", editingExpenseId);



    if(error){

        showToast(

            "Update Failed",

            error.message,

            "error"

        );

        return;
    }



    closeEditModal();

    showToast(

        "Expense Updated",

        "Changes saved.",

        "info"

    );

    loadDashboard();

}



async function editIncome(income){

    editMode = "income";

    editingIncomeId = income.id;

    document
    .getElementById("editModalTitle")
    .innerText = "Edit Income";

    document
    .getElementById("editModalText")
    .innerText = "Update this income record.";

    document
    .getElementById("editDescriptionLabel")
    .innerText = "Source";

    document.getElementById("editAmount").value =
    income.amount;

    document.getElementById("editDescription").value =
    income.source || "";

    document.getElementById("editDate").value =
    income.income_date;

    document
    .getElementById("editExpenseModal")
    .classList.add("showDeleteModal");
}



async function updateIncome(){

    const amount =
    document.getElementById("editAmount").value;

    const source =
    document.getElementById("editDescription").value;

    const income_date =
    document.getElementById("editDate").value;



    const { error } =

    await supabaseClient

    .from("income")

    .update({

        amount,
        source,
        income_date

    })

    .eq("id", editingIncomeId);



    if(error){

        showToast(

            "Update Failed",

            error.message,

            "error"

        );
        return;
    }



    closeEditModal();

    showToast(

        "Income Updated",

        "Changes saved.",

        "info"

    );

    loadDashboard();
}


async function saveEdit(){

    if(editMode === "expense"){

        await updateExpense();

    }else{

        await updateIncome();

    }

}

/* =========================
   FILTER EXPENSES
========================= */

function filterExpenses(){

    const selectedMonth =

    Number(

        document
        .getElementById("monthFilter")
        .value
    );



    const selectedYear =

    Number(

        document
        .getElementById("yearFilter")
        .value
    );



    let filteredHTML = "";

    let filteredTotal = 0;

    let monthlyIncome = 0;

    expensesData.forEach(expense => {

        const expenseDate =

        new Date(

            expense.expense_date

            ||

            expense.created_at
        );



        const expenseMonth =

        expenseDate.getMonth();



        const expenseYear =

        expenseDate.getFullYear();



        if(

            expenseMonth === selectedMonth

            &&

            expenseYear === selectedYear
        ){

            filteredTotal +=

            Number(expense.amount);



            filteredHTML += `

                <div class="statement-item">

                    <div class="statement-top">

                        <div>

                            <h4>

                                ${expense.category}

                            </h4>

                            <p>

                                ${expense.description ||

                                "No Description"}

                            </p>

                        </div>



                        <div class="statement-amount">

                            ₹${expense.amount}

                        </div>

                    </div>



                    <div class="statement-bottom">

                        <span>

                            ${expenseDate
                            .toLocaleDateString()}

                        </span>



                        <div>

                            <button

                            class="icon-btn edit-icon"

                            title="Edit"

                            onclick='editExpense(${JSON.stringify(expense)})'>

                                <i class="fa-solid fa-pen"></i>

                            </button>



                            <button

                            class="icon-btn delete-icon"

                            title="Delete"

                            onclick='deleteExpense("${expense.id}")'>

                                <i class="fa-solid fa-trash"></i>

                            </button>

                        </div>

                    </div>

                </div>

            `;
        }
    });



    document
    .getElementById("allExpenses")
    .innerHTML = filteredHTML;

    incomeData.forEach(income => {

        const incomeDate =

        new Date(

            income.income_date ||

            income.created_at
        );



        if(

            incomeDate.getMonth() === selectedMonth

            &&

            incomeDate.getFullYear() === selectedYear
        ){

            monthlyIncome +=

            Number(income.amount);
        }
    });



    document
    .getElementById("filteredExpenseTotal")
    .innerText = `₹${filteredTotal}`;



    document
    .getElementById("monthlyIncomeTotal")
    .innerText = `₹${monthlyIncome}`;



    const monthlyBalance =

    monthlyIncome - filteredTotal;



    const balanceEl =

    document
    .getElementById("monthlyBalance");



    balanceEl.innerText =

    `₹${monthlyBalance}`;



    if(monthlyBalance >= 0){

        balanceEl.style.color =
        "#22c55e";
    }
    else{

        balanceEl.style.color =
        "#ef4444";
    }
}



/* =========================
   FILTERS + SEARCH
========================= */

function getFilterState(type){

    return type === "expense"
    ? expenseFilterState
    : incomeFilterState;
}


function getFilterElements(type){

    const isExpense =
    type === "expense";

    return {

        monthFilter:
        document.getElementById(
            isExpense ? "monthFilter" : "incomeMonthFilter"
        ),

        yearFilter:
        document.getElementById(
            isExpense ? "yearFilter" : "incomeYearFilter"
        ),

        dateSelectors:
        document.getElementById(
            isExpense ? "expenseDateSelectors" : "incomeDateSelectors"
        ),

        monthSelector:
        document.getElementById(
            isExpense ? "expenseMonthSelector" : "incomeMonthSelector"
        ),

        cards:[
            document.getElementById(
                isExpense ? "expenseMonthlyCard" : "incomeMonthlyCard"
            ),
            document.getElementById(
                isExpense ? "expenseYearlyCard" : "incomeYearlyCard"
            ),
            document.getElementById(
                isExpense ? "expenseAllCard" : "incomeAllCard"
            )
        ]
    };
}


function setupFilterCards(){

    ["expense","income"].forEach(type => {

        const elements =
        getFilterElements(type);

        elements.cards.forEach(card => {

            if(!card){

                return;
            }

            card.addEventListener("click", function(){

                setTransactionPeriod(
                    type,
                    card.dataset.period
                );
            });
        });

        updateFilterControls(type);
    });
}


function setTransactionPeriod(type, period){

    getFilterState(type).period = period;

    updateFilterControls(type);

    if(type === "expense"){

        renderExpenses();
    }
    else{

        renderIncome();
    }
}


function updateFilterControls(type){

    const state =
    getFilterState(type);

    const elements =
    getFilterElements(type);

    elements.cards.forEach(card => {

        if(card){

            card.classList.toggle(
                "active",
                card.dataset.period === state.period
            );
        }
    });

    if(elements.dateSelectors){

        elements.dateSelectors.classList.toggle(
            "hide-date-selectors",
            state.period === "all"
        );
    }

    if(elements.monthSelector){

        elements.monthSelector.classList.toggle(
            "hide-selector",
            state.period !== "monthly"
        );
    }
}


function populateYearFilters(){

    const currentYear =
    new Date().getFullYear();

    const years =
    new Set([
        currentYear,
        currentYear - 1,
        currentYear - 2
    ]);

    expensesData.forEach(expense => {

        const date =
        getTransactionDate(expense, "expense");

        if(!Number.isNaN(date.getTime())){

            years.add(date.getFullYear());
        }
    });

    incomeData.forEach(income => {

        const date =
        getTransactionDate(income, "income");

        if(!Number.isNaN(date.getTime())){

            years.add(date.getFullYear());
        }
    });

    const sortedYears =
    Array.from(years)
    .sort((a,b) => b - a);

    updateYearSelect(
        document.getElementById("yearFilter"),
        sortedYears
    );

    updateYearSelect(
        document.getElementById("incomeYearFilter"),
        sortedYears
    );
}


function updateYearSelect(select, years){

    if(!select){

        return;
    }

    const currentValue =
    select.value;

    select.innerHTML =
    years.map(year => `

        <option value="${year}">
            ${year}
        </option>

    `)
    .join("");

    if(years.includes(Number(currentValue))){

        select.value = currentValue;
    }
    else{

        select.value =
        String(new Date().getFullYear());
    }
}


function getTransactionDate(record, type){

    return new Date(
        type === "expense"
        ? record.expense_date || record.created_at
        : record.income_date || record.created_at
    );
}


function matchesPeriodFilter(record, type){

    const state =
    getFilterState(type);

    if(state.period === "all"){

        return true;
    }

    const date =
    getTransactionDate(record, type);

    if(Number.isNaN(date.getTime())){

        return false;
    }

    const elements =
    getFilterElements(type);

    const selectedYear =
    Number(elements.yearFilter.value);

    if(state.period === "yearly"){

        return date.getFullYear() === selectedYear;
    }

    const selectedMonth =
    Number(elements.monthFilter.value);

    return date.getMonth() === selectedMonth
    && date.getFullYear() === selectedYear;
}


function getPeriodRecords(records, type){

    return records.filter(record =>
        matchesPeriodFilter(record, type)
    );
}


function getAmountTotal(records){

    return records.reduce(
        (total, record) => total + Number(record.amount || 0),
        0
    );
}


function formatAmount(amount){

    return `${currencySymbol}${Number(amount || 0).toLocaleString(
        "en-IN",
        { maximumFractionDigits:2 }
    )}`;
}


function formatTransactionDate(date){

    if(Number.isNaN(date.getTime())){

        return "--";
    }

    return date.toLocaleDateString();
}


function escapeHTML(value){

    return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}


function normalizeSearchText(value){

    return String(value ?? "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}


function isOrderedMatch(term, word){

    let termIndex = 0;

    for(const char of word){

        if(char === term[termIndex]){

            termIndex++;
        }

        if(termIndex === term.length){

            return true;
        }
    }

    return false;
}


function boundedLevenshtein(a, b, limit){

    if(Math.abs(a.length - b.length) > limit){

        return limit + 1;
    }

    let previous =
    Array.from(
        { length:b.length + 1 },
        (_, index) => index
    );

    for(let i = 1; i <= a.length; i++){

        const current = [i];
        let rowMin = current[0];

        for(let j = 1; j <= b.length; j++){

            const cost =
            a[i - 1] === b[j - 1] ? 0 : 1;

            current[j] =
            Math.min(
                previous[j] + 1,
                current[j - 1] + 1,
                previous[j - 1] + cost
            );

            rowMin =
            Math.min(rowMin, current[j]);
        }

        if(rowMin > limit){

            return limit + 1;
        }

        previous = current;
    }

    return previous[b.length];
}


function scoreSearchTerm(term, text){

    const words =
    text.split(/\s+/).filter(Boolean);

    let bestScore = 0;

    words.forEach(word => {

        if(word === term){

            bestScore = Math.max(bestScore, 100);
        }
        else if(word.startsWith(term)){

            bestScore = Math.max(bestScore, 90);
        }
        else if(word.includes(term)){

            bestScore = Math.max(bestScore, 78);
        }
        else if(term.length >= 3 && isOrderedMatch(term, word)){

            bestScore = Math.max(bestScore, 54);
        }

        if(term.length >= 3){

            const limit =
            term.length > 6 ? 2 : 1;

            const distance =
            boundedLevenshtein(term, word, limit);

            if(distance <= limit){

                bestScore =
                Math.max(bestScore, 64 - distance * 10);
            }
        }
    });

    return bestScore;
}


function buildSearchText(record, type){

    const date =
    getTransactionDate(record, type);

    const dateParts =
    Number.isNaN(date.getTime())
    ? ""
    : [
        date.toLocaleDateString(),
        date.toLocaleString("default", { month:"long" }),
        date.toLocaleString("default", { month:"short" }),
        date.getFullYear()
    ].join(" ");

    if(type === "expense"){

        return [
            record.category,
            record.description,
            record.amount,
            dateParts
        ].join(" ");
    }

    return [
        record.source,
        record.amount,
        dateParts
    ].join(" ");
}


function scoreRecord(record, type, normalizedQuery){

    const text =
    normalizeSearchText(
        buildSearchText(record, type)
    );

    if(!normalizedQuery){

        return 1;
    }

    if(!text){

        return 0;
    }

    if(text === normalizedQuery){

        return 120;
    }

    if(text.includes(normalizedQuery)){

        return text.startsWith(normalizedQuery)
        ? 110
        : 95;
    }

    const terms =
    normalizedQuery.split(/\s+/).filter(Boolean);

    let totalScore = 0;

    for(const term of terms){

        const score =
        scoreSearchTerm(term, text);

        if(score === 0){

            return 0;
        }

        totalScore += score;
    }

    return totalScore / terms.length;
}


function applySearch(records, type){

    const normalizedQuery =
    normalizeSearchText(currentSearchQuery);

    if(!normalizedQuery){

        return records;
    }

    return records
    .map(record => ({

        record,

        score:
        scoreRecord(
            record,
            type,
            normalizedQuery
        )
    }))
    .filter(result => result.score > 0)
    .sort((a,b) => {

        if(b.score !== a.score){

            return b.score - a.score;
        }

        return getTransactionDate(b.record, type)
        - getTransactionDate(a.record, type);
    })
    .map(result => result.record);
}


function renderEmptyState(type){

    const label =
    type === "expense" ? "expenses" : "income";

    const message =
    currentSearchQuery
    ? `No ${label} matched "${escapeHTML(currentSearchQuery)}".`
    : `No ${label} found for this filter.`;

    return `

        <div class="empty-state">

            <i class="fa-solid fa-magnifying-glass"></i>

            <p>${message}</p>

        </div>

    `;
}


function renderExpenseItem(expense){

    const expenseDate =
    getTransactionDate(expense, "expense");

    return `

        <div class="statement-item">

            <div class="statement-top">

                <div>

                    <h4>${escapeHTML(expense.category || "Expense")}</h4>

                    <p>
                        ${escapeHTML(expense.description || "No Description")}
                    </p>

                </div>

                <div class="statement-amount">
                    ${formatAmount(expense.amount)}
                </div>

            </div>

            <div class="statement-bottom">

                <span>
                    ${formatTransactionDate(expenseDate)}
                </span>

                <div>

                    <button
                    class="icon-btn edit-icon"
                    title="Edit"
                    data-expense-id="${escapeHTML(expense.id)}"
                    onclick="editExpenseById(this.dataset.expenseId)">

                        <i class="fa-solid fa-pen"></i>

                    </button>

                    <button
                    class="icon-btn delete-icon"
                    title="Delete"
                    data-expense-id="${escapeHTML(expense.id)}"
                    onclick="deleteExpense(this.dataset.expenseId)">

                        <i class="fa-solid fa-trash"></i>

                    </button>

                </div>

            </div>

        </div>

    `;
}


function renderIncomeItem(income){

    const incomeDate =
    getTransactionDate(income, "income");

    return `

        <div class="statement-item">

            <div class="statement-top">

                <div>

                    <h4>Income</h4>

                    <p>
                        ${escapeHTML(income.source || "No Source")}
                    </p>

                </div>

                <div
                class="statement-amount"
                style="color:#22c55e;">
                    ${formatAmount(income.amount)}
                </div>

            </div>

            <div class="statement-bottom">

                <span>
                    ${formatTransactionDate(incomeDate)}
                </span>

                <div>

                    <button
                    class="icon-btn edit-icon"
                    title="Edit"
                    data-income-id="${escapeHTML(income.id)}"
                    onclick="editIncomeById(this.dataset.incomeId)">

                        <i class="fa-solid fa-pen"></i>

                    </button>

                    <button
                    class="icon-btn delete-icon"
                    title="Delete"
                    data-income-id="${escapeHTML(income.id)}"
                    onclick="deleteIncome(this.dataset.incomeId)">

                        <i class="fa-solid fa-trash"></i>

                    </button>

                </div>

            </div>

        </div>

    `;
}


function renderExpenses(){

    const periodExpenses =
    getPeriodRecords(expensesData, "expense");

    const visibleExpenses =
    applySearch(periodExpenses, "expense");

    const periodIncome =
    getPeriodRecords(incomeData, "income");

    const filteredTotal =
    getAmountTotal(periodExpenses);

    const incomeTotal =
    getAmountTotal(periodIncome);

    const listHTML =
    visibleExpenses.length
    ? visibleExpenses.map(renderExpenseItem).join("")
    : renderEmptyState("expense");

    document
    .getElementById("allExpenses")
    .innerHTML = listHTML;

    document
    .getElementById("filteredExpenseTotal")
    .innerText = formatAmount(filteredTotal);

    document
    .getElementById("monthlyIncomeTotal")
    .innerText = formatAmount(incomeTotal);

    const balance =
    incomeTotal - filteredTotal;

    const balanceEl =
    document.getElementById("monthlyBalance");

    balanceEl.innerText =
    formatAmount(balance);

    balanceEl.style.color =
    balance >= 0 ? "#22c55e" : "#ef4444";
}


function renderIncome(){

    const periodIncome =
    getPeriodRecords(incomeData, "income");

    const visibleIncome =
    applySearch(periodIncome, "income");

    const listHTML =
    visibleIncome.length
    ? visibleIncome.map(renderIncomeItem).join("")
    : renderEmptyState("income");

    const incomeList =
    document.getElementById("incomeList");

    if(incomeList){

        incomeList.innerHTML = listHTML;
    }

    const incomeTotal =
    document.getElementById("filteredIncomeTotal");

    if(incomeTotal){

        incomeTotal.innerText =
        formatAmount(getAmountTotal(periodIncome));
    }

    const incomeCount =
    document.getElementById("filteredIncomeCount");

    if(incomeCount){

        incomeCount.innerText =
        periodIncome.length;
    }
}


function filterExpenses(){

    renderExpenses();
}


function filterIncome(){

    renderIncome();
}


function isSearchableRoute(){

    const route =
    getActiveRoute();

    return route === "expenses"
    || route === "income";
}


function updateSearchVisibility(){

    const topbarSearch =
    document.getElementById("topbarSearch");

    if(!topbarSearch){

        return;
    }

    topbarSearch.classList.toggle(
        "search-available",
        isSearchableRoute()
    );

    if(!isSearchableRoute()){

        closeSearch(true);
    }
}


function toggleSearch(){

    if(!isSearchableRoute()){

        return;
    }

    const searchBox =
    document.getElementById("searchBox");

    const searchButton =
    document.getElementById("searchToggleBtn");

    const searchInput =
    document.getElementById("transactionSearch");

    const shouldOpen =
    !searchBox.classList.contains("showSearchBox");

    searchBox.classList.toggle(
        "showSearchBox",
        shouldOpen
    );

    searchButton.classList.toggle(
        "active",
        shouldOpen
    );

    if(shouldOpen){

        setTimeout(() => {

            searchInput.focus();
        }, 50);
    }
}


function closeSearch(shouldClear){

    const searchBox =
    document.getElementById("searchBox");

    const searchButton =
    document.getElementById("searchToggleBtn");

    if(searchBox){

        searchBox.classList.remove("showSearchBox");
    }

    if(searchButton){

        searchButton.classList.remove("active");
    }

    if(shouldClear){

        clearSearch();
    }
}


function handleSearchInput(){

    const searchInput =
    document.getElementById("transactionSearch");

    clearTimeout(searchDebounceTimer);

    searchDebounceTimer =
    setTimeout(() => {

        currentSearchQuery =
        searchInput.value.trim();

        renderActiveTransactionView();
    }, 120);
}


function clearSearch(){

    currentSearchQuery = "";

    const searchInput =
    document.getElementById("transactionSearch");

    if(searchInput){

        searchInput.value = "";
    }

    renderActiveTransactionView();
}


function renderActiveTransactionView(){

    const route =
    getActiveRoute();

    if(route === "expenses"){

        renderExpenses();
    }

    if(route === "income"){

        renderIncome();
    }
}


function renderReports(){

    const currentMonth =
    new Date().getMonth();

    const currentYear =
    new Date().getFullYear();

    const monthLabels = [];
    const incomeTrend = [];
    const expenseTrend = [];

    for(let i = 5; i >= 0; i--){

        const date = new Date();

        date.setMonth(
            date.getMonth() - i
        );

        const month =
        date.getMonth();

        const year =
        date.getFullYear();

        monthLabels.push(

            date.toLocaleString(

                "default",

                { month:"short" }
            )
        );

        let monthIncome = 0;
        let monthExpense = 0;

        expensesData.forEach(expense => {

            const expenseDate =

            new Date(

                expense.expense_date ||

                expense.created_at
            );

            if(

                expenseDate.getMonth() === month

                &&

                expenseDate.getFullYear() === year
            ){

                monthExpense +=

                Number(expense.amount);
            }
        });

        incomeData.forEach(income => {

            const incomeDate =

            new Date(

                income.income_date ||

                income.created_at
            );

            if(

                incomeDate.getMonth() === month

                &&

                incomeDate.getFullYear() === year
            ){

                monthIncome +=

                Number(income.amount);
            }
        });

        incomeTrend.push(monthIncome);

        expenseTrend.push(monthExpense);
    }



    let monthlyIncome = 0;
    let monthlyExpense = 0;

    let highestExpense = 0;

    let monthlyIncomeCount = 0;
    let monthlyExpenseCount = 0;

    let highestExpenseName = "--";

    const categoryTotals = {};



    expensesData.forEach(expense => {

        const expenseDate =

        new Date(

            expense.expense_date ||

            expense.created_at
        );



        if(

            expenseDate.getMonth() === currentMonth

            &&

            expenseDate.getFullYear() === currentYear
        ){

            const amount =

            Number(expense.amount);



            monthlyExpense += amount;
            monthlyExpenseCount++;



            if(amount > highestExpense){

                highestExpense = amount;

                highestExpenseName =
                expense.description || expense.category;
            }



            categoryTotals[expense.category] =

            (categoryTotals[expense.category] || 0)

            +

            amount;
        }
    });



    incomeData.forEach(income => {

        const incomeDate =

        new Date(

            income.income_date ||

            income.created_at
        );



        if(

            incomeDate.getMonth() === currentMonth

            &&

            incomeDate.getFullYear() === currentYear
        ){

            monthlyIncome +=

            Number(income.amount);
            monthlyIncomeCount++;
        }
    });



    let topCategory = "--";

    let highestCategoryAmount = 0;



    Object.entries(categoryTotals)

    .forEach(([category, amount]) => {

        if(amount > highestCategoryAmount){

            highestCategoryAmount = amount;

            topCategory = category;
        }
    });



    document
    .getElementById("reportSavings")
    .innerText =
    formatCurrency(monthlyIncome - monthlyExpense);



    let monthlyTransactions = 0;

    expensesData.forEach(expense => {

        const expenseDate =

        new Date(

            expense.expense_date ||

            expense.created_at
        );

        if(

            expenseDate.getMonth() === currentMonth

            &&

            expenseDate.getFullYear() === currentYear
        ){

            monthlyTransactions++;
        }
    });

    incomeData.forEach(income => {

        const incomeDate =

        new Date(

            income.income_date ||

            income.created_at
        );

        if(

            incomeDate.getMonth() === currentMonth

            &&

            incomeDate.getFullYear() === currentYear
        ){

            monthlyTransactions++;
        }
    });

    document
    .getElementById("reportTransactions")
    .innerText =
    monthlyTransactions;


    document
    .getElementById(
    "reportTransactionsDetails"
    )
    .innerText =

    `${monthlyIncomeCount} Income | ${monthlyExpenseCount} Expense`;



    document
    .getElementById("reportTopCategory")
    .innerText =
    topCategory;


    document
    .getElementById(
    "reportTopCategoryDetails"
    )
    .innerText =
    formatCurrency(highestCategoryAmount);



    document
    .getElementById("reportHighestExpense")
    .innerText =
    formatCurrency(highestExpense);


    document
    .getElementById(
    "reportHighestExpenseDetails"
    )
    .innerText =
    highestExpenseName;


    /* ===== CHARTS ===== */

    if(incomeExpenseChart){

        incomeExpenseChart.destroy();
    }

    if(expenseCategoryChart){

        expenseCategoryChart.destroy();
    }



    const incomeCanvas =
    document.getElementById(
    "incomeExpenseChart"
    );

    if(incomeCanvas){

        incomeExpenseChart =
        new Chart(

            incomeCanvas,

            {

                type:"line",

                data:{

                    labels:monthLabels,

                    datasets:[

                        {

                            label:"Income",

                            data:incomeTrend,

                            borderColor:"#22c55e",

                            borderWidth:3,

                            pointRadius:4,

                            pointHoverRadius:6,

                            tension:0.25,

                            fill:false
                        },

                        {

                            label:"Expense",

                            data:expenseTrend,

                            borderColor:"#ef4444",

                            borderWidth:3,

                            pointRadius:4,

                            pointHoverRadius:6,

                            tension:0.25,

                            fill:false
                        }
                    ]
                },

                options:{

                    responsive:true,

                    maintainAspectRatio:false,

                    interaction:{

                        intersect:false,

                        mode:"index"
                    },

                    plugins:{

                        legend:{

                            position:"top",

                            labels:{

                                color:"#cbd5e1",

                                usePointStyle:true,

                                pointStyle:"circle",

                                padding:20
                            }
                        }
                    },

                    scales:{

                        x:{

                            grid:{
                                display:false
                            },

                            ticks:{
                                color:"#94a3b8"
                            }
                        },

                        y:{

                            beginAtZero:true,

                            grid:{
                                color:"rgba(255,255,255,0.05)"
                            },

                            ticks:{
                                color:"#94a3b8"
                            }
                        }
                    }
                }
            }
        );
    }



    

    /* ===== DONUT CHART ===== */

    const totalExpense =
    Object.values(categoryTotals)

    .reduce(

    (sum,val)=>

    sum + val,

    0
    );

    document
    .getElementById(
    "totalExpenseAmount"
    )
    .innerText =
    formatCurrency(totalExpense);

    const chartColors = [

        "#3b82f6",
        "#8b5cf6",
        "#22c55e",
        "#f59e0b",
        "#ef4444",
        "#06b6d4"
    ];


    /* LEGEND */

    let legendHTML = "";

    Object.entries(categoryTotals)

    .forEach(

    ([category, amount], index) => {

        const percent =

        totalExpense > 0

        ?

        (

            amount /

            totalExpense

            *

            100

        ).toFixed(1)

        :

        0;

        legendHTML += `

        <div class="legend-item">

            <div class="legend-left">

                <span
                class="legend-color"

                style="background:
                ${chartColors[index]}">

                </span>

                <span class="legend-name">

                    ${category}

                </span>

            </div>

            <div class="legend-right">

                <div class="legend-amount">

                    ${formatCurrency(amount)}

                </div>

                <div class="legend-percent">

                    ${percent}%

                </div>

            </div>

        </div>

        `;
    });

    document
    .getElementById(
    "expenseLegend"
    )
    .innerHTML =
    legendHTML;


    /* CHART */

    const expenseCanvas =
    document.getElementById(
    "expenseCategoryChart"
    );

    if(expenseCanvas){

        expenseCategoryChart =
        new Chart(

            expenseCanvas,

            {

                type:"doughnut",

                data:{

                    labels:
                    Object.keys(
                        categoryTotals
                    ),

                    datasets:[{

                        data:
                        Object.values(
                            categoryTotals
                        ),

                        backgroundColor:
                        chartColors,

                        borderWidth:0,

                        hoverOffset:8
                    }]
                },

                options:{

                    responsive:true,

                    maintainAspectRatio:true,

                    cutout:"72%",

                    plugins:{

                        legend:{
                            display:false
                        }
                    }
                }
            }
        );
    }

    let recentTransactions = [

        ...expensesData.map(expense => ({

            type:"Expense",

            amount:expense.amount,

            description:
            expense.description ||

            expense.category,

            date:
            expense.expense_date ||

            expense.created_at
        })),

        ...incomeData.map(income => ({

            type:"Income",

            amount:income.amount,

            description:
            income.source,

            date:
            income.income_date ||

            income.created_at
        }))
    ];

    recentTransactions.sort(

    (a,b)=>

    new Date(b.date)

    -

    new Date(a.date)

    );

    recentTransactions =

    recentTransactions.slice(0,5);

    let reportHTML = "";

    recentTransactions.forEach(item => {

        reportHTML += `

        <div class="report-row">

            <div>

                ${new Date(item.date)
                .toLocaleDateString()}

            </div>

            <div class="${
                item.type === "Income"

                ?

                "report-income"

                :

                "report-expense"
            }">

                ${item.type}

            </div>

            <div>

                ${item.description}

            </div>

            <div>

                ${item.type === "Income" ? "+" : "-"}${formatCurrency(item.amount)}

            </div>

        </div>

        `;
    });

    document
    .getElementById(
    "reportsTransactionsTable"
    )
    .innerHTML =
    reportHTML;
}




/* =========================
   LOAD DASHBOARD
========================= */

async function loadDashboard(){

    const {

        data: { user }

    } = await supabaseClient.auth.getUser();




    /* EXPENSES */

    const {

        data: expenses

    } = await supabaseClient

    .from("expenses")

    .select("*")

    .eq("user_id", user.id)

    .order(

        "expense_date",

        { ascending:false }
    );




    /* INCOME */

    const {

        data: incomes

    } = await supabaseClient

    .from("income")

    .select("*")

    .eq("user_id", user.id)

    .order(
        "income_date",
        { ascending:false }
    );



    expensesData = expenses || [];

    incomeData = incomes || [];



    let monthlyExpense = 0;
    let monthlyIncome = 0;


    const currentMonth =

    new Date().getMonth();



    const currentYear =

    new Date().getFullYear();


    expensesData.forEach(expense => {

        const amount =
        Number(expense.amount);

        const expenseDate =
        new Date(
            expense.expense_date ||
            expense.created_at
        );

        if(

            expenseDate.getMonth() === currentMonth

            &&

            expenseDate.getFullYear() === currentYear
        ){

            monthlyExpense += amount;
        }
    });




    /* =========================
        LATEST TRANSACTIONS
    ========================= */

    let recentHTML = "";

    const transactions = [];

    expensesData.forEach(expense => {

        transactions.push({

            type: "expense",

            ...expense,

            transactionDate:

            expense.expense_date ||

            expense.created_at
        });
    });

    incomeData.forEach(income => {

        transactions.push({

            type: "income",

            ...income,

            transactionDate:

            income.income_date ||

            income.created_at
        });
    });

    transactions.sort(

    (a,b)=>

    new Date(b.transactionDate)

    -

    new Date(a.transactionDate)

    );

    transactions.slice(0,5).forEach(item => {

        const transactionDate =

        new Date(item.transactionDate);



        const isIncome =

        item.type === "income";



        recentHTML += `

        <div class="statement-item">

            <div class="statement-top">

                <div>

                    <h4>

                        ${isIncome ? "Income" : escapeHTML(item.category || "Expense")}

                    </h4>

                    <p>

                        ${isIncome

                        ? escapeHTML(item.source || "No Source")

                        : escapeHTML(item.description || "No Description")}

                    </p>

                </div>



                <div

                class="statement-amount"

                style="color:${isIncome ? "#22c55e" : "#ef4444"};">

                    ${formatCurrency(item.amount)}

                </div>

            </div>



            <div class="statement-bottom">

                <span>

                    ${transactionDate.toLocaleDateString()}

                </span>



                <div>

                    ${isIncome ? `

                    <button

                    class="icon-btn edit-icon"

                    data-income-id="${escapeHTML(item.id)}"

                    onclick="editIncomeById(this.dataset.incomeId)">

                        <i class="fa-solid fa-pen"></i>

                    </button>

                    <button

                    class="icon-btn delete-icon"

                    data-income-id="${escapeHTML(item.id)}"

                    onclick="deleteIncome(this.dataset.incomeId)">

                        <i class="fa-solid fa-trash"></i>

                    </button>

                    ` :

                    `

                    <button

                    class="icon-btn edit-icon"

                    data-expense-id="${escapeHTML(item.id)}"

                    onclick="editExpenseById(this.dataset.expenseId)">

                        <i class="fa-solid fa-pen"></i>

                    </button>

                    <button

                    class="icon-btn delete-icon"

                    data-expense-id="${escapeHTML(item.id)}"

                    onclick="deleteExpense(this.dataset.expenseId)">

                        <i class="fa-solid fa-trash"></i>

                    </button>

                    `
                    }

                </div>

            </div>

        </div>

        `;
    });

    document
    .getElementById("expenseContainer")
    .innerHTML = recentHTML;





    /* INCOME */

    let incomeHTML = "";



    incomeData.forEach(income => {

    const incomeAmount =
    Number(income.amount);

    const incomeDate =
    new Date(

        income.income_date ||

        income.created_at
    );

    if(

        incomeDate.getMonth() === currentMonth

        &&

        incomeDate.getFullYear() === currentYear
    ){

        monthlyIncome += incomeAmount;
    }



    incomeHTML += `

    <div class="statement-item">

        <div class="statement-top">

            <div>

                <h4>

                    Income

                </h4>

                <p>

                    ${income.source}

                </p>

            </div>



            <div
            class="statement-amount"

            style="color:#22c55e;">

                ${formatCurrency(income.amount)}

            </div>

        </div>



        <div class="statement-bottom">

            <span>

                ${incomeDate
                .toLocaleDateString()}

            </span>



            <div>

                <button

                class="icon-btn edit-icon"

                data-income-id="${escapeHTML(income.id)}"

                onclick="editIncomeById(this.dataset.incomeId)">

                    <i class="fa-solid fa-pen"></i>

                </button>



                <button

                class="icon-btn delete-icon"

                data-income-id="${escapeHTML(income.id)}"

                onclick="deleteIncome(this.dataset.incomeId)">

                    <i class="fa-solid fa-trash"></i>

                </button>

            </div>

        </div>

    </div>

    `;
});



    document
    .getElementById("incomeList")
    .innerHTML = incomeHTML;


    const categoryTotals = {};

    expensesData.forEach(expense => {

        const expenseDate =

        new Date(

            expense.expense_date ||

            expense.created_at
        );



        if(

            expenseDate.getMonth() === currentMonth

            &&

            expenseDate.getFullYear() === currentYear
        ){

            const category =

            expense.category || "Other";



            categoryTotals[category] =

            (categoryTotals[category] || 0)

            +

            Number(expense.amount);
        }
    });


    /* TOTALS */

    const balance =

    monthlyIncome - monthlyExpense;



    document
    .getElementById("monthlyExpenseCard")
    .innerText = formatCurrency(monthlyExpense);

    document
    .getElementById("monthlyIncomeCard")
    .innerText = formatCurrency(monthlyIncome);

    let topCategory = "--";

    let highestAmount = 0;



    Object.entries(categoryTotals)

    .forEach(([category, amount]) => {

        if(amount > highestAmount){

            highestAmount = amount;

            topCategory = category;
        }
    });



    document
    .getElementById("topCategory")
    .innerText = topCategory;

    document
    .getElementById("monthlyBalanceCard")
    .innerText = formatCurrency(balance);



    const balanceElement =

    document
    .getElementById("monthlyBalanceCard");



    if(balance < 0){

        balanceElement.style.color =
        "#ef4444";
    }
    else{

        balanceElement.style.color =
        "#22c55e";
    }



    /* AUTO FILTER */

    populateYearFilters();

    if(!filtersInitialized){

        document
        .getElementById("monthFilter")
        .value = currentMonth;

        document
        .getElementById("yearFilter")
        .value = currentYear;

        document
        .getElementById("incomeMonthFilter")
        .value = currentMonth;

        document
        .getElementById("incomeYearFilter")
        .value = currentYear;

        filtersInitialized = true;
    }

    filterExpenses();

    filterIncome();

    renderReports();

}





/* =========================
   LOGOUT
========================= */

async function logout(){

    await supabaseClient.auth.signOut();

    window.location.replace("login.html");
}


/* =========================
   MODERN DATE PICKER
========================= */

flatpickr(

    "#expenseDate",

    {

        dateFormat:"Y-m-d",

        defaultDate:"today",

        theme:"dark",

        disableMobile:true
    }
);

flatpickr(

    "#incomeDate",

    {

        dateFormat:"Y-m-d",

        defaultDate:"today",

        disableMobile:true
    }
);

/* =========================
   INIT
========================= */

setupFilterCards();

loadUserInfo();

loadRoute();

loadDashboard();

setTodayDate();
