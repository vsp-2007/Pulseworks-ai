import axios from "axios";

const api = axios.create({
    baseURL : "http://localhost:3000/api",
    timeout: 10000,

});

api.interceptors.request.use((config) =>{
    const token = localStorage.getItem("token")
    if (token) config.headers.Authorization = `Bearer ${token}`
    return config
});


//Advance concept-Use this on upcomming classes if needed 
//[Runs on every respons : a 401 means the token is missing or expired which removes the local storage]
//          ||
//         \||/
//          \/
// api.interceptors.response.use()

export default api;
