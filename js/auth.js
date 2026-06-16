/* =========================
   REGISTER
========================= */

async function register(){



    const fullName =

    document
    .getElementById("fullName")
    .value
    .trim();



    const email =

    document
    .getElementById("email")
    .value
    .trim();



    const password =

    document
    .getElementById("password")
    .value
    .trim();




    if(

        fullName === ""

        ||

        email === ""

        ||

        password === ""
    ){

        alert("Please fill all fields");

        return;
    }




    const {

        data,

        error

    } = await supabaseClient.auth.signUp({

        email: email,

        password: password,

        options: {

            data: {

                full_name: fullName
            }
        }
    });




    if(error){

        alert(error.message);
    }
    else{

        window.location.replace(

            "dashboard.html"
        );
    }
}





/* =========================
   LOGIN
========================= */

async function login(){



    const email =

    document
    .getElementById("email")
    .value
    .trim();



    const password =

    document
    .getElementById("password")
    .value
    .trim();




    if(

        email === ""

        ||

        password === ""
    ){

        alert("Please fill all fields");

        return;
    }




    const {

        data,

        error

    } =

    await supabaseClient.auth.signInWithPassword({

        email: email,

        password: password
    });




    if(error){

        alert(error.message);
    }
    else{

        window.location.replace(

            "dashboard.html"
        );
    }
}



/* =========================
   GOOGLE LOGIN
========================= */

async function googleLogin(){

    const { error } =

    await supabaseClient.auth.signInWithOAuth({

        provider:"google",

        options:{

            redirectTo:

            "https://kharcha-finance.netlify.app/dashboard.html"
        }
    });




    if(error){

        alert(error.message);
    }
}
