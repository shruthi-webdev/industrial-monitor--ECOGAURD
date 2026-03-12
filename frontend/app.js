async function predict() {

const data = {

CO2: parseFloat(document.getElementById("co2").value),
NH3: parseFloat(document.getElementById("nh3").value),
Benzene: parseFloat(document.getElementById("benzene").value),
Alcohol: parseFloat(document.getElementById("alcohol").value),
Smoke: parseFloat(document.getElementById("smoke").value),
Noise: parseFloat(document.getElementById("noise").value),

temperature: parseFloat(document.getElementById("temp").value),
humidity: parseFloat(document.getElementById("humidity").value),
wind: parseFloat(document.getElementById("wind").value),

workers: parseFloat(document.getElementById("workers").value),
age: parseFloat(document.getElementById("age").value)

};

const response = await fetch("http://127.0.0.1:5000/predict",{

method: "POST",

headers: {
"Content-Type": "application/json"
},

body: JSON.stringify(data)

});

const result = await response.json();

document.getElementById("pollution").innerText = result.pollution_level;
document.getElementById("future").innerText = result.future_pollution;
document.getElementById("anomaly").innerText = result.anomaly;
document.getElementById("risk").innerText = result.worker_risk;

}