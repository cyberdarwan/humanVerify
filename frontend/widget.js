let mouseMovements = [];
let clicks = [];
let typing = [];
let startTime;


// Function to start recording user interactions
function startRecording() {
    console.log("startRecording called"); // Debug: Check if this function is called
    // Get the initial time
    startTime = new Date().getTime();    

    // Get the interaction area
    const interactionArea = document.getElementById('interaction-area');

    // Add event listeners to record mouse movements, clicks and typing
    interactionArea.addEventListener('mousemove', recordMouseMove);
    interactionArea.addEventListener('click', recordClick);
    document.addEventListener('keydown', recordTyping);
}

// Function to record mouse movements
function recordMouseMove(event) {
    console.log("recordMouseMove called"); // Debug: Check if this function is called
    // Calculate the elapsed time since the start of recording
    const time = new Date().getTime() - startTime;

    // Create an object to store mouse movement data
    const movement = {
        x: event.clientX, // X-coordinate of the mouse
        y: event.clientY, // Y-coordinate of the mouse
        t: time, // Elapsed time
        vx: event.movementX, // Mouse movement in the X-axis
        vy: event.movementY // Mouse movement in the Y-axis
    };

    // Push the mouse movement data to the array
    mouseMovements.push(movement);
    console.log("Mouse movements: ", mouseMovements)
}

// Function to record clicks
function recordClick(event) {
    console.log("recordClick called"); // Debug: Check if this function is called
    // Calculate the elapsed time since the start of recording
    const time = new Date().getTime() - startTime;

    // Create an object to store click data
    const click = {
        x: event.clientX, // X-coordinate of the click
        y: event.clientY, // Y-coordinate of the click
        t: time // Elapsed time
    };

    // Push the click data to the array
    clicks.push(click);
    console.log("Clicks: ", clicks)
}

// Function to record typing
function recordTyping(event) {
    console.log("recordTyping called"); // Debug: Check if this function is called
    // Calculate the elapsed time since the start of recording
    const time = new Date().getTime() - startTime;
    // Create an object to store typing data
    const type = {
        key: event.key, // key pressed
        t: time // Elapsed time
    };
    // Push the typing data to the array
    typing.push(type);
    console.log("Typing: ", typing)
}

// Function to remove event listeners
function stopRecording() {
    const interactionArea = document.getElementById('interaction-area');
    interactionArea.removeEventListener('mousemove', recordMouseMove);
    interactionArea.removeEventListener('click', recordClick);
    document.removeEventListener('keydown', recordTyping);
}

// Function to send the recorded data to the backend
async function sendTestRequest() {
    // Remove all event listeners
    stopRecording();

    console.log("sendTestRequest function started"); // Log message for debugging

    // Create an object to send to the backend
    const testData = {
        "behavior": { // data collected
            "mouse": mouseMovements, // Mouse movement data
            "clicks": clicks, // Click data
            "typing": typing, // Typing data
        },
        "fingerprint": { // data of the user
            "userAgent": navigator.userAgent, // User agent
            "screen": { // Screen info
                "width": screen.width,
                "height": screen.height
            },
            "webgl": true // webgl true
        }
    };
    console.log("Sending test data:", testData); // Log message for debugging

    try {
        // Send data to the server
        const response = await fetch('http://127.0.0.1:5000/api/verify', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(testData) // Data to send in JSON format
        });
        if (!response.ok) { // If the request failed
            throw new Error(`HTTP error! status: ${response.status}`); // throw an error
        }
        console.log("Request successful, processing response"); // Log message for debugging
        const result = await response.json(); // Parse the JSON response
        console.log("Request successful, response: ", result); // Log message for debugging
        alert(`Result: ${JSON.stringify(result, null, 2)}`); // Show the result
    } catch (error) {
        console.error('Error:', error); // Log the error
    }
}
// Start recording after 5 seconds
setTimeout(() => {
    startRecording();
}, 5000);
console.log("setTimeout executed")