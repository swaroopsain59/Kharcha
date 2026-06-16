let expensesData = [];
let incomeData = [];
let editingExpenseId = null;
let editingIncomeId = null;
let incomeExpenseChart = null;
let expenseCategoryChart = null;
let editMode = "expense";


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



function navigate(route){

    window.location.hash = route;
}



function loadRoute(){

    const hash =

    window.location.hash.replace("#","")

    || "dashboard";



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
   CATEGORY SELECT
========================= */

function selectCategory(button, value){

    document
    .querySelectorAll(

        ".category-chip"
    )
    .forEach(chip => {

        chip.classList.remove(

            "active-category"
        );
    });



    button.classList.add(

        "active-category"
    );



    document
    .getElementById("category")

    .value = value;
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

        alert("Fill all fields");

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

        alert(error.message);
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

        alert("Fill all fields");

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

        alert(error.message);
    }
    else{

        document
        .getElementById("incomeAmount")
        .value = "";



        document
        .getElementById("incomeSource")
        .value = "";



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

            alert(error.message);
        }
        else{

            modal.classList.remove(

                "showDeleteModal"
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

            alert(error.message);
        }
        else{

            modal.classList.remove(

                "showDeleteModal"
            );

            loadDashboard();
        }
    };
}

async function editExpense(expense){

    editMode = "expense";

    editingExpenseId = expense.id;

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

        alert(error.message);

        return;
    }



    document
    .getElementById("editExpenseModal")
    .classList.remove("showDeleteModal");



    loadDashboard();

}



async function editIncome(income){

    editMode = "income";

    editingIncomeId = income.id;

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

        alert(error.message);
        return;
    }



    document
    .getElementById("editExpenseModal")
    .classList.remove("showDeleteModal");



    loadDashboard();
}


async function saveEdit(){

    if(editMode === "expense"){

        updateExpense();
    }
    else{

        updateIncome();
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
    `₹${monthlyIncome - monthlyExpense}`;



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
    `₹${highestCategoryAmount} spent`;



    document
    .getElementById("reportHighestExpense")
    .innerText =
    `₹${highestExpense}`;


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
    `₹${totalExpense}`;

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

                    ₹${amount}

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

                ${item.type === "Income" ? "+" : "-"}₹${item.amount}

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



    expensesData = expenses;

    incomeData = incomes;



    let monthlyExpense = 0;
    let monthlyIncome = 0;


    const currentMonth =

    new Date().getMonth();



    const currentYear =

    new Date().getFullYear();


    expenses.forEach(expense => {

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

    expenses.forEach(expense => {

        transactions.push({

            type: "expense",

            ...expense,

            transactionDate:

            expense.expense_date ||

            expense.created_at
        });
    });

    incomes.forEach(income => {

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

                        ${isIncome ? "Income" : item.category}

                    </h4>

                    <p>

                        ${isIncome

                        ? item.source

                        : (item.description || "No Description")}

                    </p>

                </div>



                <div

                class="statement-amount"

                style="color:${isIncome ? "#22c55e" : "#ef4444"};">

                    ₹${item.amount}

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

                    onclick='editIncome(${JSON.stringify(item)})'>

                        <i class="fa-solid fa-pen"></i>

                    </button>

                    <button

                    class="icon-btn delete-icon"

                    onclick='deleteIncome("${item.id}")'>

                        <i class="fa-solid fa-trash"></i>

                    </button>

                    ` :

                    `

                    <button

                    class="icon-btn edit-icon"

                    onclick='editExpense(${JSON.stringify(item)})'>

                        <i class="fa-solid fa-pen"></i>

                    </button>

                    <button

                    class="icon-btn delete-icon"

                    onclick='deleteExpense("${item.id}")'>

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



    incomes.forEach(income => {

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

                ₹${income.amount}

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

                onclick='editIncome(${JSON.stringify(income)})'>

                    <i class="fa-solid fa-pen"></i>

                </button>



                <button

                class="icon-btn delete-icon"

                onclick='deleteIncome("${income.id}")'>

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

    expenses.forEach(expense => {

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
    .innerText = `₹${monthlyExpense}`;

    document
    .getElementById("monthlyIncomeCard")
    .innerText = `₹${monthlyIncome}`;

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
    .innerText = `₹${balance}`;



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

    document
    .getElementById("monthFilter")
    .value = currentMonth;



    document
    .getElementById("yearFilter")
    .value = currentYear;



    filterExpenses();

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

loadUserInfo();

loadRoute();

loadDashboard();

setTodayDate();