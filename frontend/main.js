let banner = document.getElementById("banner")
let input = document.getElementById("input")
let btn = document.getElementById("btn")

btn.addEventListener("click", (e) => {
    console.log(input.value)
    banner.textContent = "Hello!, " + input.value 
})