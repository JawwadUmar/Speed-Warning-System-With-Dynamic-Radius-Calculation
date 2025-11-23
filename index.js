const button = document.getElementById('start')
const speedParagraph = document.getElementById("currentspeed");
const locationParagraph = document.getElementById("location");
const radiusParagraph = document.getElementById("radius");
const safeCurveSpeedParagraph = document.getElementById("safeCurveSpeed");
const warningParagraph = document.getElementById("warning");
const warningSound1 = document.getElementById("warningSound1");
const warningSound2 = document.getElementById("warningSound2");


function deg2rad(deg) {
    return deg * (Math.PI / 180);
}

function calculateDistance(lat1, lon1, lat2, lon2) {
    //Calculates the distance in Kilometres
    const earthRadius = 6371; // Radius of the Earth in kilometers
  
    const dLat = deg2rad(lat2 - lat1);
    const dLon = deg2rad(lon2 - lon1);
  
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(deg2rad(lat1)) * Math.cos(deg2rad(lat2)) *
      Math.sin(dLon / 2) * Math.sin(dLon / 2);
  
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    const distance = earthRadius * c;
  
    return distance;
}

function calculateRadius(queue){
  if(queue.length <3){
    return 0;
  }

  p0 = queue[0];
  p1 = queue[1];
  p2 = queue[2];

  x = calculateDistance(p0.lat, p0.lon, p1.lat, p1.lon);
  y = calculateDistance(p1.lat, p1.lon, p2.lat, p2.lon);
  z = calculateDistance(p2.lat, p2.lon, p1.lat, p1.lon);

  curveRadius = (x*y*z)/(Math.sqrt((x+y+z) * (y+z-x) * (z+x-y) * (x+y -z)));

  return curveRadius;
}

function safeCurveSpeed(radius){

  var safeSpeed = Math.sqrt((0.22) * 9.8 * radius) * (18/5);
  return Math.min(safeSpeed, 80);
}

function isSafe(currentspeed, safeSPeed){
  if(currentspeed > safeSPeed +20){
     warningParagraph.textContent = "Warning: Speed Limit Exceeded!";
     warningSound2.play();
  }

  else if(currentspeed > safeSPeed +10){
    warningParagraph.textContent = "Warning: Speed Limit Exceeded!";
    warningSound1.play();
  }

  else{
    warningParagraph.textContent = "";
    warningSound1.pause();
    warningSound2.pause();
    warningSound1.currentTime = 0;
    warningSound2.currentTime = 0;
  }
}


function updateHTML(lat, long, radius, speed){

  locationParagraph.textContent = `Latitude: ${lat}, Longitude: ${long}`;
  radiusParagraph.textContent = `Radius: ${radius|| 'N/A'}`;
  speedParagraph.textContent = `${Math.round(speed)} km/h`;

  const safeSpeed = safeCurveSpeed(radius);
  safeCurveSpeedParagraph.textContent = `${Math.round(safeSpeed)} km/h`;
  isSafe(speed, safeSpeed);
}


function isValidData(newData, oldData){
  dist = calculateDistance(newData.lat, newData.lon, oldData.lat, oldData.long);

  if(dist >= 0.005){
    return true;
  }

  return false;
}


const queue = [];

function watchCoords(callback) {
  if (!navigator.geolocation) {
    throw new Error("Geolocation not supported");
  }

  const id = navigator.geolocation.watchPosition(
    (pos) => {
      const newData = {
        lat: pos.coords.latitude,
        lon: pos.coords.longitude,
        speed: pos.coords.speed * 3.6,
        timestamp: pos.timestamp || Date.now()
      };

      if(queue.length == 0){
        queue.push(newData);
      }

      else if(isValidData(newData, queue[queue.length -1])){
        queue.push(newData);
      }

      if(queue.length > 3){
        queue.shift();
      }

      radius = callback(queue);
      updateHTML(newData.lat, newData.lon, radius, newData.speed);
    },
    (err) => console.error(err),
    { enableHighAccuracy: true }
  );

  return () => navigator.geolocation.clearWatch(id);
}

let isTracking = false;

function startTracking() {
  if (isTracking) {
    console.log('Already tracking');
    return;
  }
  
  try {
    // Clear the queue when starting fresh
    queue.length = 0;
    
    // Start watching coordinates and pass calculateRadius as callback
    stopWatching = watchCoords(calculateRadius);
    isTracking = true;

    console.log('Speed tracking started');
    button.textContent = '🛑 Stop';
    button.classList.toggle('selected');
    
  } catch (error) {
    console.error('Failed to start tracking:', error);
    alert('Geolocation is not supported by your browser');
  }
}

function stopTracking() {
  if (stopWatching) {
    stopWatching();
    stopWatching = null;
    isTracking = false;
    console.log('Speed tracking stopped');
  }

  speedParagraph.textContent = "0 km/h";
  locationParagraph.textContent = "Click on the Start Button to track location";
  button.textContent = '🔑 Start';
  radiusParagraph.textContent = "N/A"; 
  tangentParagraph.textContent = "N/A";
  safeCurveSpeedParagraph.textContent = "N/A";
  warningParagraph.textContent = "";
  warningSound1.pause();
  warningSound2.pause();
  warningSound1.currentTime = 0;
  warningSound2.currentTime = 0;

  button.classList.toggle('selected');
}


button.addEventListener('click', function() {
  if (!isTracking) {
    startTracking();
  } else {
    stopTracking();
  }
});

